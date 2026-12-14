package br.ldz.tvretro;
import android.app.*;
import android.os.*;
import android.graphics.*;
import android.view.*;
import android.widget.*;
import android.webkit.*;
import android.content.*;
import android.media.AudioManager;
import android.text.format.DateFormat;
import java.io.*;
import java.util.*;
import com.google.zxing.*;
import com.google.zxing.common.BitMatrix;

public class MainActivity extends Activity {
 FrameLayout root,box;
 ImageView frame, room; boolean interior;
 WebView player;
 Panel panel; AudioManager audio; int lastLevel; boolean fill;
 SharedPreferences prefs;
 Remote remote;
 int model,ch;
 boolean full,clock,standby,mobile; long minute=-1; volatile boolean active;
 AlertDialog dialog;
 boolean checking,notifyCheck;
 protected void onActivityResult(int request,int result,Intent data){
  super.onActivityResult(request,result,data);
  if(request==771&&Build.VERSION.SDK_INT>=26){
   if(getPackageManager().canRequestPackageInstalls())Updates.install(this);
   else Updates.info(this,"Instalação cancelada. Você pode tentar novamente pelo menu.");
  }
 }
 String grade,catalog;int custom,gradeRequest;boolean fetching,manualGrade;
 final int[][] bounds={{43,1358,178,94,901,706},{191,1238,288,68,864,670},{130,1319,265,77,913,696},{0,1380,20,48,1338,753}};
 volatile String[] names; boolean zap; int pending=-1; String picks;
 final String[] years={"1980","1990","2000","2020"};
 String asset(String name){
  try(InputStream in=getAssets().open(name);Scanner s=new Scanner(in,"UTF-8")){return s.useDelimiter("\\A").next();}
  catch(Exception ex){throw new IllegalStateException(ex);}
 }
 public void onCreate(Bundle b){
  super.onCreate(b);
  mobile=getPackageName().endsWith(".mobile");
  prefs=getPreferences(0);
  zap=prefs.getBoolean("zap",true);
  picks=prefs.getString("picks","[0,2,5,10,12,15]");
  model=prefs.getInt("model",0); ch=prefs.getInt("ch",0);clock=prefs.getBoolean("clock",true);
  if(!prefs.getBoolean("sorted6",false)){
   try{
    org.json.JSONArray order=new org.json.JSONArray(asset("order.json")),old=new org.json.JSONArray(picks);
    int[] mapped=new int[20];for(int i=0;i<20;i++)mapped[order.getInt(i)-1]=i;
    ArrayList<Integer> keep=new ArrayList<>();
    for(int i=0;i<old.length();i++)keep.add(mapped[old.getInt(i)]);
    ch=mapped[ch];picks=keep.toString();
    prefs.edit().putInt("ch",ch).putString("picks",picks).putBoolean("sorted6",true).apply();
   }catch(Exception ex){android.util.Log.w("Retro","Ordem dos canais",ex);}
  }
  getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
  root=new FrameLayout(this);root.setBackgroundColor(Color.BLACK);setContentView(root);
  interior=prefs.getBoolean("interior",true);
  room=new ImageView(this);room.setScaleType(ImageView.ScaleType.FIT_XY);root.addView(room);
  frame=new ImageView(this);frame.setScaleType(ImageView.ScaleType.FIT_XY);root.addView(frame);
  box=new FrameLayout(this);box.setBackgroundColor(Color.BLACK);root.addView(box);
  player=new WebView(this);player.setBackgroundColor(Color.BLACK);box.addView(player);
  panel=new Panel(this);root.addView(panel);
  audio=(AudioManager)getSystemService(AUDIO_SERVICE);
  fill=prefs.getBoolean("fill",true);
  box.setOutlineProvider(new ViewOutlineProvider(){
   public void getOutline(View v,Outline o){
    o.setRoundRect(0,0,v.getWidth(),v.getHeight(),(full||model==3)?0:v.getHeight()*(model==2?.035f:.105f));
   }
  });
  box.setClipToOutline(true);  WebSettings s=player.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);
  s.setMediaPlaybackRequiresUserGesture(false);s.setAllowContentAccess(false);s.setAllowFileAccess(false);
  player.setWebChromeClient(new WebChromeClient());
  player.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView w,String u){return true;}
   public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return r.isForMainFrame();}
  });
  Catalog.init(this);
  root.post(()->{layout();info();box.setScaleY(.01f);box.animate().scaleY(1).setDuration(340).start();});
  remote=new Remote(this);
  if(mobile){
   root.addOnLayoutChangeListener((v,l,t,r,bottom,ol,ot,or,ob)->{
    if(or>ol&&ob>ot&&(r-l!=or-ol||bottom-t!=ob-ot))root.post(this::layout);
   });
   root.postDelayed(()->{if(active&&panel.page<0&&!standby)display("Toque para abrir o menu");},900);
  }
 }
 void load(){
  player.loadDataWithBaseURL("https://"+getPackageName()+"/",asset("player.html").replace("/*SNOW*/",asset("snow.js")).replace("/*GRADE*/",grade).replace("/*CATALOG*/",catalog).replace("/*PICKS*/",picks).replace("/*ZAP*/",""+zap).replace("/*CHANNEL*/",""+ch),"text/html","UTF-8",null);
 }
 void place(View v,int x,int y,int w,int h){
  FrameLayout.LayoutParams p=new FrameLayout.LayoutParams(w,h);p.leftMargin=x;p.topMargin=y;v.setLayoutParams(p);
 }
 // Coordinates in each original product photograph, before cutting off the remote.
 void stage(Bitmap tv,int left){
  Bitmap scene=Bitmap.createBitmap(tv.getWidth(),941,Bitmap.Config.ARGB_8888);
  Canvas c=new Canvas(scene);c.translate(-left,0);
  Paint p=new Paint(Paint.ANTI_ALIAS_FLAG|Paint.FILTER_BITMAP_FLAG);
  int[][] shells={{48,9,1350,893,28},{205,7,1228,896,62},{137,10,1306,895,38},{9,36,1368,834,7}};
  int[] b=shells[model];
  p.setShader(new RadialGradient(0,0,1,0xcb180b02,0x00180b02,Shader.TileMode.CLAMP));
  c.save();c.translate((b[0]+b[2])/2,model==3?904:914);c.scale((b[2]-b[0])*.54f,26);c.drawCircle(0,0,1,p);c.restore();
  Matrix translate=new Matrix();translate.setTranslate(left,0);
  BitmapShader photo=new BitmapShader(tv,Shader.TileMode.CLAMP,Shader.TileMode.CLAMP);
  photo.setLocalMatrix(translate);p.setShader(photo);
  if(model==3){
   for(int pos:new int[]{0,1}){
    Path foot=new Path();foot.moveTo(pos==0?150:1184,830);foot.lineTo(pos==0?188:1221,830);
    foot.lineTo(pos==0?142:1264,906);foot.lineTo(pos==0?108:1235,906);foot.close();c.drawPath(foot,p);
   }
  }else{
   int[][] feet={{114,197,1194,1275,926},{260,343,1090,1173,926},{179,312,1127,1258,917}};
   int[] f=feet[model];for(int i:new int[]{0,2})c.drawRoundRect(f[i],b[3]-18,f[i+1],f[4],10,10,p);
  }
  if(model==1){
   Path body=new Path();body.moveTo(300,23);body.quadTo(725,-15,1135,25);body.quadTo(1204,28,1207,98);
   body.quadTo(1248,460,1212,835);body.quadTo(1206,888,1155,892);
   body.quadTo(708,909,278,893);body.quadTo(220,890,215,830);body.quadTo(180,435,223,90);
   body.quadTo(230,25,300,23);body.close();c.drawPath(body,p);
  }else c.drawRoundRect(b[0],b[1],b[2],b[3],b[4],b[4],p);
  frame.setImageBitmap(scene);
 }
 void layout(){
  int w=root.getWidth(),h=root.getHeight();int[] a=bounds[model];
  float k=Math.min(h*.965f/941,w*.98f/(a[1]-a[0]));
  int x=(w-(int)((a[1]-a[0])*k))/2,y=(h-(int)(941*k))/2;
  room.setVisibility(interior&&!full?View.VISIBLE:View.GONE);
  if(interior&&!full){
   if(room.getDrawable()==null)try(InputStream in=getAssets().open("interior.png")){
    room.setImageBitmap(BitmapFactory.decodeStream(in));
   }catch(IOException e){interior=false;}
   int sw=w,sh=h;
   if(mobile){
    sw=Math.min(w,Math.round(h*16f/9));sh=Math.min(h,Math.round(w*9f/16));
    place(room,(w-sw)/2,(h-sh)/2,sw,sh);
   }
   k=Math.min(sh*.868f/941,sw*.714f/(a[1]-a[0]));
   x=(int)(w*.5f+sw*.02f-(a[1]-a[0])*k/2);
   y=(int)(h*.5f+sh*.382f-(model==3?906:920)*k);
  }
  frame.setVisibility(full?View.GONE:View.VISIBLE);
  if(!full){
   try(InputStream in=getAssets().open(years[model]+".png")){
    BitmapRegionDecoder d=BitmapRegionDecoder.newInstance(in,false);
    Bitmap bitmap=d.decodeRegion(new Rect(a[0],0,a[1],941),null);d.recycle();
    Canvas c=new Canvas();
    // Replace the example picture with the dark glass opening.
    Bitmap clean=bitmap.copy(Bitmap.Config.ARGB_8888,true);c.setBitmap(clean);
    Paint p=new Paint(3);p.setColor(Color.BLACK);
    int[][] glass={{175,91,1082,803,67},{285,65,1155,741,75},{262,74,1181,776,27},{20,48,1358,801,0}};
    int[] g=glass[model];c.drawRoundRect(g[0]-a[0],g[1],g[2]-a[0],g[3],g[4],g[4],p);
    if(interior)stage(clean,a[0]);else frame.setImageBitmap(clean);
   }catch(IOException e){full=true;}
   place(frame,x,y,(int)((a[1]-a[0])*k),(int)(941*k));
  }
  int left=full?0:x+(int)((a[2]-a[0])*k),top=full?0:y+(int)(a[3]*k);
  int bw=full?w:(int)(a[4]*k),bh=full?h:(int)(a[5]*k);
  place(box,left,top,bw,bh);
  box.invalidateOutline();fit();remote.model=model;
 }
 void fit(){
  // The first channel contains 4:3 footage inside a 16:9 video.
  float zoom=!fill?1f:(full||model==3)?1f:1.03f;
  player.setScaleX(zoom);player.setScaleY(zoom);
 }
 int level(){return audio.isStreamMute(3)?0:audio.getStreamVolume(3);}
 final Runnable watch=new Runnable(){
  public void run(){
   if(!active)return;
   long t=System.currentTimeMillis()/60000;
   if(clock&&minute!=t){minute=t;panel.invalidate();}
   int now=level();
   if(now!=lastLevel){lastLevel=now;panel.showVolume();}
   root.postDelayed(this,250);
  }
 };
 void display(String t){panel.showInfo(t);}
 String number(int n){return String.format(Locale.ROOT,"%02d",n);}
 void info(){display(names[ch]);}
 final Runnable commit=()->{int n=pending;pending=-1;if(n>=0&&n<names.length)tune(n);};
 void digit(int n){
  root.removeCallbacks(commit);
  if(pending>=0){pending=pending*10+n;commit.run();return;}
  pending=n;
  if(n*10>=names.length)commit.run();else {display("CANAL "+n+"_");root.postDelayed(commit,1100);}
 }
 void choose(){
  String[] labels=new String[names.length-1];for(int i=0;i<labels.length;i++)labels[i]=names[i<custom?i:i+1];
  boolean[] selected=new boolean[labels.length];
  try{org.json.JSONArray arr=new org.json.JSONArray(picks);for(int i=0;i<arr.length();i++){int j=arr.getInt(i);selected[j<custom?j:j-1]=true;}}catch(Exception ignored){}
  dialog=new AlertDialog.Builder(this).setTitle("Canal "+custom+" • Minha programação")
   .setMultiChoiceItems(labels,selected,(d,i,v)->selected[i]=v)
   .setNegativeButton("Cancelar",null).setPositiveButton("Salvar",(d,n)->{
    ArrayList<Integer> rows=new ArrayList<>();for(int i=0;i<labels.length;i++)if(selected[i])rows.add(i<custom?i:i+1);
    if(rows.isEmpty()){display("Selecione ao menos um canal");return;}
    picks=rows.toString();prefs.edit().putString("picks",picks).apply();
    player.evaluateJavascript("mix("+picks+");schedule.resetMix()",null);tune(custom);
   }).show();
 } void tune(int n){
  pending=-1;root.removeCallbacks(commit);ch=(n+names.length)%names.length;prefs.edit().putInt("ch",ch).apply();
  fit();player.evaluateJavascript("tune("+ch+")",null);info();
 }
 void menu(){panel.open(0);} void pair(){panel.open(4);panel.qr=null;int generation=++panel.generation;
  new Thread(()->{
   try{
    String url=remote.start();
    BitMatrix m=new MultiFormatWriter().encode(url+"#"+remote.pin,BarcodeFormat.QR_CODE,260,260);
    Bitmap b=Bitmap.createBitmap(260,260,Bitmap.Config.ARGB_8888);
    for(int y=0;y<260;y++)for(int x=0;x<260;x++)b.setPixel(x,y,m.get(x,y)?Color.BLACK:Color.WHITE);
    runOnUiThread(()->{
     if(!active||panel.page!=4||generation!=panel.generation)return;
     panel.qr=b;panel.address=url;panel.code=remote.pin;panel.invalidate();
     panel.postDelayed(()->{if(active&&panel.page==4&&panel.generation==generation)pair();},120000);
    });
   }catch(Exception e){runOnUiThread(()->{if(panel.page==4){panel.close();display("Confira a conexão Wi-Fi");}});}
  }).start();
 }
 void power(){
  standby=!standby;panel.close();pending=-1;root.removeCallbacks(commit);
  panel.info=false;panel.volume=false;box.animate().cancel();
  if(standby){
   getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
   player.loadUrl("about:blank");box.animate().scaleY(.01f).setDuration(250).start();
  }else{
   getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
   box.animate().scaleY(1f).setDuration(280).start();load();info();
  }
  panel.invalidate();
 } void command(String key){
  if(!active)return;
  if(standby){if(key.equals("off")||key.equals("info")||key.equals("play"))power();return;}
  if(dialog!=null && dialog.isShowing())dialog.dismiss();
  if(!key.matches("plus|minus|mute"))panel.close(); switch(key){
   case "up":tune(ch+1);break;
   case "down":tune(ch-1);break;
   case "full":full=!full;layout();info();break;
   case "model":model=(model+1)%years.length;full=false;prefs.edit().putInt("model",model).apply();layout();info();break;
   case "play":player.evaluateJavascript("toggle()",null);break;
   case "info":info();break;
   case "off":power();break;
   case "plus":case "minus":case "mute":
    AudioManager am=(AudioManager)getSystemService(AUDIO_SERVICE);
    am.adjustStreamVolume(3,key.equals("mute")?101:key.equals("plus")?1:-1,0);
    panel.showVolume();break;
   default:if(key.matches("[0-9]{1,2}")&&Integer.parseInt(key)<names.length)tune(Integer.parseInt(key));
  }
 }
 public boolean dispatchKeyEvent(KeyEvent e){
  int k=e.getKeyCode();String action;
  if(mobile&&standby&&k==4){if(e.getAction()==1)finish();return true;}
  if(standby){if(e.getAction()==0&&e.getRepeatCount()==0&&(k==23||k==66||k==85))power();return true;}
  if(panel.page>=0&&k!=24&&k!=25&&k!=164){if(e.getAction()==0&&e.getRepeatCount()==0)panel.key(k);return true;} switch(k){
   case 19:case 166:action="up";break;
   case 20:case 167:action="down";break;
   case 21:action="model";break;
   case 22:action="full";break;
   case 23:case 66:case 82:case 4:action="menu";break;
   case 85:action="play";break;
   case 24:action="plus";break;
   case 25:action="minus";break;
   case 164:action="mute";break;
   default:if(k>=7&&k<=16){if(e.getAction()==0&&e.getRepeatCount()==0)digit(k-7);return true;}else return super.dispatchKeyEvent(e);
  }
  if(e.getAction()==0 && (e.getRepeatCount()==0||k==24||k==25)){if(action.equals("menu"))menu();else command(action);}
  return true;
 }
 public void onWindowFocusChanged(boolean focus){super.onWindowFocusChanged(focus);if(focus)getWindow().getDecorView().setSystemUiVisibility(5894);}
 protected void onResume(){super.onResume();active=true;remote.resume();lastLevel=level();root.post(watch);player.onResume();Updates.check(this,false);if(root.getWidth()>0&&!standby){tune(ch);if(panel.page==4)pair();}}
 protected void onPause(){active=false;pending=-1;root.removeCallbacks(commit);root.removeCallbacks(watch);player.evaluateJavascript("if(ready)player.pauseVideo()",null);player.onPause();remote.stop();super.onPause();}
 protected void onDestroy(){remote.stop();box.removeAllViews();player.destroy();super.onDestroy();}
}









