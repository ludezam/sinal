package br.ldz.tvretro;

import android.app.AlertDialog;
import android.content.*;
import android.content.pm.*;
import android.database.*;
import android.net.Uri;
import android.os.*;
import android.provider.*;
import android.widget.Toast;
import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import java.util.Arrays;
import org.json.JSONObject;

public final class Updates extends ContentProvider {
 static final String MIME="application/vnd.android.package-archive";
 static final String BASE="ludezam/sinal/";
 static File apk(Context c){return new File(c.getCacheDir(),"retro-update.apk");}
 static Uri uri(Context c){return Uri.parse("content://"+c.getPackageName()+".updates/app.apk");}
 // Only the specific, verified update can be granted to the installer.
 public boolean onCreate(){return true;}
 public String getType(Uri u){return uri(getContext()).equals(u)?MIME:null;}
 public ParcelFileDescriptor openFile(Uri u,String mode)throws FileNotFoundException{
  if(!"r".equals(mode)||getType(u)==null)throw new FileNotFoundException();
  return ParcelFileDescriptor.open(apk(getContext()),ParcelFileDescriptor.MODE_READ_ONLY);
 }
 public Cursor query(Uri u,String[] fields,String selection,String[] args,String sort){
  if(getType(u)==null)return null;
  if(fields==null)fields=new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
  MatrixCursor out=new MatrixCursor(fields);
  MatrixCursor.RowBuilder row=out.newRow();
  for(String key:fields){
   if(OpenableColumns.SIZE.equals(key))row.add(apk(getContext()).length());
   else if(OpenableColumns.DISPLAY_NAME.equals(key))row.add("TV-Retro-LDZ.apk");
   else row.add(null);
  }
  return out;
 }
 public Uri insert(Uri u,ContentValues values){throw new UnsupportedOperationException();}
 public int delete(Uri u,String s,String[] args){throw new UnsupportedOperationException();}
 public int update(Uri u,ContentValues v,String s,String[] args){throw new UnsupportedOperationException();}

 static HttpURLConnection open(String url)throws IOException{
  HttpURLConnection conn=(HttpURLConnection)new URL(url).openConnection();
  conn.setUseCaches(false);conn.setConnectTimeout(10000);conn.setReadTimeout(20000);
  conn.setRequestProperty("User-Agent","TV-Retro-LDZ");
  conn.setInstanceFollowRedirects(false);
  if(conn.getResponseCode()!=200){conn.disconnect();throw new IOException();}
  return conn;
 }
 // Hash the installed APK using Git's blob format, independent of unrelated commits.
 static String blob(File file)throws Exception{
  MessageDigest md=MessageDigest.getInstance("SHA-1");
  md.update(("blob "+file.length()+"\0").getBytes("US-ASCII"));
  try(InputStream stream=new FileInputStream(file)){
   byte[] buf=new byte[65536];int n;
   while((n=stream.read(buf))!=-1)md.update(buf,0,n);
  }
  StringBuilder hex=new StringBuilder();
  for(byte b:md.digest())hex.append(Integer.toHexString(256+(b&255)).substring(1));
  return hex.toString();
 }
 static void download(Context c,String name,String sha)throws Exception{
  File dest=apk(c);
  if(dest.isFile()&&sha.equals(blob(dest)))return;
  File tmp=File.createTempFile("new-", ".apk",c.getCacheDir());
  HttpURLConnection h=open("https://raw.githubusercontent.com/"+BASE+"main/TV90/"+name+"?v="+sha);
  try{
   try(InputStream in=h.getInputStream();OutputStream out=new FileOutputStream(tmp)){
    byte[] buf=new byte[65536];int n,total=0;
    while((n=in.read(buf))!=-1){
     if((total+=n)>67108864)throw new IOException();
     out.write(buf,0,n);
    }
   }
   if(!sha.equals(blob(tmp))||!tmp.renameTo(dest))throw new IOException();
  }finally{h.disconnect();tmp.delete();}
 }
 static String version(Context c){
  try{return c.getPackageManager().getPackageInfo(c.getPackageName(),0).versionName;}
  catch(Exception e){return "?";}
 }
 static PackageInfo verify(Context c)throws Exception{
  PackageManager pm=c.getPackageManager();
  PackageInfo old=pm.getPackageInfo(c.getPackageName(),PackageManager.GET_SIGNATURES);
  PackageInfo next=pm.getPackageArchiveInfo(apk(c).getPath(),PackageManager.GET_SIGNATURES);
  if(next==null||!old.packageName.equals(next.packageName)||old.signatures==null||
     old.signatures.length==0||!Arrays.equals(old.signatures,next.signatures))throw new SecurityException();
  return next.versionCode>old.versionCode?next:null;
 }
 static void info(MainActivity a,String message){
  Toast.makeText(a,message,Toast.LENGTH_LONG).show();
 }
 static void install(MainActivity a){
  try{
   if(Build.VERSION.SDK_INT>=26&&!a.getPackageManager().canRequestPackageInstalls()){
    info(a,"Permita a instalação para TV Retrô LDZ e volte.");
    a.startActivityForResult(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
       Uri.parse("package:"+a.getPackageName())),771);
    return;
   }
   if(verify(a)==null)throw new SecurityException();
   a.startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(uri(a),MIME)
     .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
  }catch(Exception error){info(a,"Não foi possível iniciar a instalação neste aparelho.");}
 }
 static void check(MainActivity a,boolean manual){
  if(a.checking){if(manual){a.notifyCheck=true;info(a,"Verificando atualização…");}return;}
  if(!manual&&Math.abs(System.currentTimeMillis()-a.prefs.getLong("checkedAt",0))<21600000L)return;
  a.checking=true;a.notifyCheck=manual;
  if(manual)info(a,"Versão "+version(a)+" • Consultando o GitHub…");
  new Thread(()->{
   try{
    String name=a.mobile?"TV-Retro-LDZ-Celular.apk":"TV90.apk";
    HttpURLConnection h=open("https://api.github.com/repos/"+BASE+"contents/TV90/"+name+"?ref=main");
    String sha;
    try(java.util.Scanner s=new java.util.Scanner(h.getInputStream(),"UTF-8")){
     sha=new JSONObject(s.useDelimiter("\\A").next()).getString("sha");
    }finally{h.disconnect();}
    if(!sha.matches("[0-9a-f]{40}"))throw new IOException();
    PackageInfo next=null;
    if(!sha.equals(blob(new File(a.getApplicationInfo().sourceDir)))){
     if(!apk(a).exists()||!sha.equals(blob(apk(a)))){
      a.runOnUiThread(()->{if(a.active&&a.notifyCheck)info(a,"Baixando para conferir a versão…");});
     }
     download(a,name,sha);
     next=verify(a);
    }else apk(a).delete();
    PackageInfo update=next;
    a.runOnUiThread(()->{
     a.checking=false;
     if(!a.active||a.isFinishing()||a.standby)return;
     if(update!=null&&(a.panel.page>=0||a.dialog!=null&&a.dialog.isShowing()))return;
     a.prefs.edit().putLong("checkedAt",System.currentTimeMillis()).apply();
     if(update==null){
      if(a.notifyCheck)info(a,"TV Retrô LDZ "+version(a)+" já está atualizada.");
      return;
     }
     a.dialog=new AlertDialog.Builder(a).setTitle("Atualização disponível")
      .setMessage("TV Retrô LDZ • "+(a.mobile?"Celular":"TV")+"\nVersão "+version(a)+" → "+update.versionName+"\nInstalar agora?")
      .setNegativeButton("Depois",null).setPositiveButton("Instalar",(d,w)->install(a)).show();
    });
   }catch(Exception e){
    a.runOnUiThread(()->{a.checking=false;if(a.active&&a.notifyCheck)info(a,e instanceof SecurityException?
     "APK recusado. Pacote ou assinatura incompatível.":"Não foi possível verificar a atualização. Tente novamente.");});
   }
  },"retro-update").start();
 }
}