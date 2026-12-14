package br.ldz.tvretro;
import java.net.*;
import java.io.*;
import java.util.*;
import java.security.SecureRandom;
import android.graphics.*;
class Remote {
 final MainActivity app;
 final SecureRandom rng=new SecureRandom();
 volatile int model;
 volatile String pin="",token="";
 volatile ServerSocket server;
 long expiry;
 int tries;
 String address;
 Remote(MainActivity a){app=a;token=a.prefs.getString("paired","");}
 void resume(){if(!token.isEmpty())new Thread(()->{try{listen();}catch(IOException ignored){}}).start();}
 synchronized void forget(){token="";app.prefs.edit().remove("paired").apply();stop();}
 synchronized String start()throws Exception{
  listen();pin=""+(1000+rng.nextInt(9000));tries=0;expiry=System.currentTimeMillis()+120000;
  return address;
 }
 synchronized void listen()throws IOException{
  if(!app.active)throw new IOException();
  if(server==null){
   InetAddress ip=null;
   for(NetworkInterface n:Collections.list(NetworkInterface.getNetworkInterfaces())){
    if(!n.isUp()||n.isLoopback())continue;
    for(InetAddress a:Collections.list(n.getInetAddresses()))if(a instanceof Inet4Address&&a.isSiteLocalAddress())ip=a;
    if(ip!=null)break;
   }
   if(ip==null)throw new IOException();
   ServerSocket s=new ServerSocket(18791,5,ip);server=s;
   address="http://"+ip.getHostAddress()+":18791/";
   new Thread(()->{while(!s.isClosed()){
    try(Socket c=s.accept()){c.setSoTimeout(2000);handle(c,s);}catch(Exception ignored){}
   }}).start();
  }
  
 }
 synchronized void stop(){
  if(server!=null)try{server.close();}catch(Exception ignored){}
  server=null;pin="";
 }
 void handle(Socket c,ServerSocket s)throws Exception{
  if(!c.getInetAddress().isSiteLocalAddress())return;
  InputStream in=c.getInputStream();StringBuilder h=new StringBuilder();
  for(int i=0;i<8192;i++){
   int b=in.read();if(b<0)return;h.append((char)b);
   if(b==10 && h.length()>4 && h.substring(h.length()-4).equals("\r\n\r\n"))break;
  }
  String[] lines=h.toString().split("\r\n"),req=lines[0].split(" ");
  String auth="",origin="",host="";
  for(String l:lines){
   int p=l.indexOf(':');if(p<0)continue;
   String key=l.substring(0,p).toLowerCase(Locale.ROOT),v=l.substring(p+1).trim();
   if(key.equals("x-ldz"))auth=v;
   if(key.equals("host"))host=v;
   if(key.equals("origin"))origin=v;
  }
  if(s!=server||!address.equals("http://"+host+"/"))return;
  String path=req[1],type="text/plain";byte[] bytes;
  if(req[0].equals("GET")&&path.equals("/")){
   type="text/html";bytes=app.asset("remote.html").replace("/*NAMES*/",new org.json.JSONArray(Arrays.asList(app.names)).toString().replace("<","\\u003c")).getBytes("UTF-8");
  }else if(req[0].equals("GET")&&path.matches("/[0123].png")){
   int i=path.charAt(1)-48;
   try(InputStream file=app.getAssets().open(app.years[i]+".png")){
    BitmapRegionDecoder d=BitmapRegionDecoder.newInstance(file,false);
    int[][] r={{1388,18,1640,929},{1248,45,1498,930},{1336,38,1585,925},{1425,30,1671,870}};
    int[] a=r[i];Bitmap b=d.decodeRegion(new Rect(a[0],a[1],a[2],a[3]),null);d.recycle();
    ByteArrayOutputStream out=new ByteArrayOutputStream();b.compress(Bitmap.CompressFormat.JPEG,93,out);b.recycle();bytes=out.toByteArray();type="image/jpeg";
   }
  }else if(req[0].equals("POST")&&address.equals(origin+"/")){
   String res="denied";
   if(path.equals("/pair")&&tries++<6&&System.currentTimeMillis()<expiry&&!pin.isEmpty()&&pin.equals(auth)){
    synchronized(this){if(s!=server||!pin.equals(auth))return;token=UUID.randomUUID().toString();pin="";res=token;app.prefs.edit().putString("paired",token).apply();}
    app.runOnUiThread(()->{if(app.panel.page==4)app.panel.close();app.display("Celular conectado");});
   }else if(!token.isEmpty()&&token.equals(auth)&&path.matches("/(up|down|full|model|play|off|info|plus|minus|mute|state|[0-9]{1,2})")){
    if(!path.equals("/state"))app.runOnUiThread(()->{if(s==server)app.command(path.substring(1));});
    res=""+model;
   }
   bytes=res.getBytes("UTF-8");
  }else return;
  OutputStream out=c.getOutputStream();
  out.write(("HTTP/1.1 200 OK\r\nConnection: close\r\nCache-Control: no-store\r\nX-Frame-Options: DENY\r\nContent-Type: "+type+"; charset=utf-8\r\nContent-Length: "+bytes.length+"\r\n\r\n").getBytes("UTF-8"));out.write(bytes);
 }
}



