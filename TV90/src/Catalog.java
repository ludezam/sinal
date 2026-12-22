package br.ldz.tvretro;
import java.io.*;
import java.net.HttpURLConnection;
import java.util.*;
import org.json.*;
import android.util.Base64;

final class Catalog {
 static final String URL="https://raw.githubusercontent.com/ludezam/sinal/main/TV90/assets/canais.json";
 static final String KEY="catalog8";
 static final int LIMIT=1048576;
 final String data;
 final String[] names;
 final int custom;
 static int number(Object n,int min)throws JSONException{
  if(!(n instanceof Number)||((Number)n).doubleValue()!=((Number)n).intValue())throw new JSONException("Número inválido");
  int value=((Number)n).intValue();
  if(value<min||value>604800)throw new JSONException("Duração inválida");
  return value;
 }
 Catalog(String raw)throws Exception{
  if(raw.getBytes("UTF-8").length>LIMIT)throw new IOException();
  org.json.JSONTokener tok=new org.json.JSONTokener(raw);JSONArray all=new JSONArray(tok);if(tok.nextClean()!=0)throw new IOException();
  if(all.length()<1||all.length()>99)throw new IOException();
  ArrayList<String> titles=new ArrayList<>();
  for(int i=0;i<all.length();i++){
   JSONArray channel=all.getJSONArray(i);
   if(channel.length()!=2||!(channel.get(0) instanceof String))throw new IOException();
   String name=channel.getString(0).trim();
   if(name.isEmpty()||name.length()>48||titles.contains(name)||name.equals("Minha programação"))throw new IOException();
   titles.add(name);
   JSONArray videos=channel.getJSONArray(1);
   if(videos.length()==0)throw new IOException();
   for(int j=0;j<videos.length();j++){
    JSONArray v=videos.getJSONArray(j);
    if(v.length()<3||v.length()>4||!(v.get(0) instanceof String)||!v.getString(0).matches("[a-zA-Z0-9_-]{11}")||
       !(v.get(2) instanceof String)||v.getString(2).trim().isEmpty())throw new IOException();
    number(v.get(1),1);
    if(v.length()==4)number(v.get(3),0);
   }
  }
  custom=0;
  titles.add(custom,"Minha programação");
  names=titles.toArray(new String[0]);
  data=all.toString();
 }
 static int resolve(List<String> next,String old){
  int index=next.indexOf(old);
  if(index<0&&(old.equals("Novelas de IA")||old.equals("Retrô-bug - Novelas de IA")))return next.indexOf("Fora de Época • Novelas de IA");
  return index;
 }
 void apply(MainActivity a)throws Exception{
  List<String> next=Arrays.asList(names);
  JSONArray selected=new JSONArray(a.picks),mapped=new JSONArray();
  String[] old=a.names;
  if(old!=null){
   a.ch=a.ch>=old.length||a.ch<0?0:Math.max(0,resolve(next,old[a.ch]));
   for(int i=0;i<selected.length();i++){
    int index=selected.optInt(i,-1);
    if(index>=0&&index<old.length){
     int j=resolve(next,old[index]);
     if(j>=0&&j!=custom)mapped.put(j);
    }
   }
  }else for(int i=0;i<selected.length();i++){
   int j=selected.optInt(i,-1);
   if(j>=0&&j<names.length&&j!=custom)mapped.put(j);
  }
  if(mapped.length()==0)mapped.put(1);
  if(a.ch<0||a.ch>=names.length)a.ch=1;
  a.names=names;a.custom=custom;a.picks=mapped.toString();
  String base=Base64.encodeToString(data.getBytes("UTF-8"),Base64.NO_WRAP);
  a.grade=a.asset("grade.js");
  a.catalog="JSON.parse(decodeURIComponent(escape(atob('"+base+"'))))";
  a.prefs.edit().putString(KEY,data).putString("picks",a.picks).putInt("ch",a.ch).apply();
 }
 static void init(MainActivity a){
  if(!a.prefs.getBoolean("channelZero",false)){
   try{
    JSONArray before=new JSONArray(a.picks),after=new JSONArray();
    for(int i=0;i<before.length();i++)after.put(before.getInt(i)+1);
    a.ch=a.ch==19?0:a.ch+1;
    a.picks=after.toString();
    a.prefs.edit().putBoolean("channelZero",true).putInt("ch",a.ch).putString("picks",a.picks).apply();
   }catch(Exception ex){a.ch=1;a.picks="[1]";}
  }
  String local=a.asset("canais.json");
  try{new Catalog(a.prefs.getString(KEY,local)).apply(a);}
  catch(Exception e){
   try{new Catalog(local).apply(a);}catch(Exception invalid){throw new IllegalStateException(invalid);}
  }
  a.load();refresh(a,false);
 }
 static void refresh(MainActivity a,boolean manual){
  if(manual){a.manualGrade=true;a.display("Consultando programação…");}
  if(a.fetching)return;
  a.fetching=true;a.gradeRequest++;
  new Thread(()->{
   try{
    HttpURLConnection c=Updates.open(URL+"?t="+System.currentTimeMillis()/60000);
    ByteArrayOutputStream bytes=new ByteArrayOutputStream();
    try(InputStream in=c.getInputStream()){
     byte[] buf=new byte[16384];int n;
     while((n=in.read(buf))!=-1){
      if(bytes.size()+n>LIMIT)throw new IOException();
      bytes.write(buf,0,n);
     }
    }finally{c.disconnect();}
    Catalog fresh=new Catalog(bytes.toString("UTF-8"));
    a.runOnUiThread(()->finish(a,fresh));
   }catch(Exception e){a.runOnUiThread(()->finish(a,null));}
  },"retro-grade").start();
 }
 static void finish(MainActivity a,Catalog fresh){
  boolean manual=a.manualGrade;
  a.fetching=false;a.manualGrade=false;
  if(a.isDestroyed()||a.isFinishing())return;
  if(fresh==null){if(manual)a.display("Falha na consulta • Grade anterior mantida");return;}
  if(fresh.data.equals(a.prefs.getString(KEY,""))){if(manual)a.display("Programação já atualizada");return;}
  if(a.dialog!=null&&a.dialog.isShowing()||a.panel.page>=0||!a.active||a.standby){
   int request=a.gradeRequest;a.root.postDelayed(()->{if(!a.isDestroyed()&&request==a.gradeRequest)finish(a,fresh);},1500);return;
  }
  try{
   fresh.apply(a);a.load();a.display("Grade atualizada • "+a.names.length+" canais");
  }catch(Exception e){a.display("Não foi possível atualizar a grade");}
 }
}