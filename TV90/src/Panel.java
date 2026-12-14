package br.ldz.tvretro;
import android.graphics.*;
import android.view.*;
import android.text.format.DateFormat;
import java.util.Locale;

class Panel extends View {
 final MainActivity a;
 final Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);
 final int green=0xff83ff39, gold=0xfff1c78a, paper=0xfffff2db, ink=0xff111714;
 Bitmap qr; String address="",code=""; int generation;
 int page=-1,index,previous;
 boolean info,volume;
 String warning="";
 final Runnable endInfo=()->{info=false;warning="";invalidate();};
 final Runnable endVolume=()->{volume=false;invalidate();};
 Panel(MainActivity owner){super(owner);a=owner;if(a.mobile)setClickable(true);}
 float downX,downY;
 int downPage;
 boolean multi;
 @Override public boolean onTouchEvent(MotionEvent event){
  if(!a.mobile)return super.onTouchEvent(event);
  int action=event.getActionMasked();
  if(action==MotionEvent.ACTION_DOWN){
   downX=event.getX();downY=event.getY();downPage=page;multi=false;return true;
  }
  if(action==MotionEvent.ACTION_POINTER_DOWN)multi=true;
  if(action!=MotionEvent.ACTION_UP||multi||downPage!=page)return true;
  float dx=event.getX()-downX,dy=event.getY()-downY;
  float limit=Math.max(ViewConfiguration.get(getContext()).getScaledTouchSlop()*3,getHeight()*.09f);
  if(Math.max(Math.abs(dx),Math.abs(dy))>limit){
   if(a.standby)return true;
   if(page==1){index=((index/10+(dy>0||dx>0?-1:1)+(a.names.length+9)/10)%((a.names.length+9)/10))*10;invalidate();}
   else if(page<0)a.command(Math.abs(dy)>Math.abs(dx)?(dy<0?"up":"down"):(dx<0?"model":"full"));
   return true;
  }
  performClick();
  return true;
 }
 @Override public boolean performClick(){
  super.performClick();
  if(a.standby){a.power();return true;}
  if(page<0){a.menu();return true;}
  int hit=TouchMap.hit(page,index,downX,downY,getWidth(),getHeight());
  if(hit==TouchMap.BACK)back();
  else if(hit==TouchMap.NEXT){index=(index/10+1)*10%((a.names.length+9)/10*10);invalidate();}
  else if(hit>=0&&hit<entries().length){index=hit;select();}
  return true;
 }
 void showInfo(String s){warning=s;info=true;removeCallbacks(endInfo);postDelayed(endInfo,3400);invalidate();}
 void showVolume(){volume=true;removeCallbacks(endVolume);postDelayed(endVolume,2300);invalidate();}
 void open(int n){
  page=n;index=n==1?a.ch:n==2?a.model:0;invalidate();
 }
 void close(){page=-1;invalidate();}
 void back(){if(page==0)close();else {page=0;index=previous;invalidate();}}
 String[] entries(){
  if(page==1)return a.names;
  if(page==2)return new String[]{"1980   Madeira","1990   Grafite","2000   Prata","2020+   Titânio"};
  return new String[]{"Canais","Aparelho","Tela cheia","Imagem","Controle pelo celular","Relógio","Ajuda","Ambiente","Pausa / Ao vivo","Desligar","Zapping inteligente","Minha grade","Recarregar","Voltar à TV","Atualizações"};
 }
 void select(){
  if(page==4){if(index==1){a.remote.forget();close();a.display("Celular esquecido");}else back();return;}
  if(page==3){back();return;}
  if(page==1){close();a.tune(index);return;}
  if(page==2){close();a.model=index;a.prefs.edit().putInt("model",index).apply();a.full=false;a.layout();a.info();return;}
  previous=index;close();
  switch(index){
   case 0:open(1);break;
   case 1:open(2);break;
   case 2:a.command("full");break;
   case 3:a.fill=!a.fill;a.prefs.edit().putBoolean("fill",a.fill).apply();a.fit();a.display(a.fill?"PREENCHER":"ORIGINAL");break;
   case 4:a.pair();break;
   case 5:a.clock=!a.clock;a.prefs.edit().putBoolean("clock",a.clock).apply();a.info();break;
   case 6:open(3);break;
   case 7:a.interior=!a.interior;a.prefs.edit().putBoolean("interior",a.interior).apply();a.full=false;a.layout();break; case 10:a.zap=!a.zap;a.prefs.edit().putBoolean("zap",a.zap).apply();
    a.player.evaluateJavascript("schedule.setEnabled("+a.zap+")",null);a.tune(a.ch);break;
   case 11:a.choose();break;
   case 12:a.load();break;
   case 13:break; case 14:
    a.dialog=new android.app.AlertDialog.Builder(a).setTitle("Atualizações • "+Updates.version(a))
     .setItems(new String[]{"Atualizar programação","Verificar atualização do app"},(d,i)->{
       if(i==0)Catalog.refresh(a,true);else Updates.check(a,true);
     }).show();break;
   case 8:a.command("play");break;
   case 9:a.command("off");
  }
 }
 void key(int k){
  if(k==4||k==82){back();return;}
  if(k==23||k==66){select();return;}
  if(page==3)return;
  if(page==4){if(k>=19&&k<=22)index=1-index;invalidate();return;}
  if(page==1){
   if(k==19||k==21||k==167)index--;
   if(k==20||k==22||k==166)index++;
   index=(index+a.names.length)%a.names.length;invalidate();return;
  }
  if(page==0){
   if(k==19)index=index<2?14:index-2;
   if(k==20)index=index==14?0:Math.min(14,index+2);
   if(k==21)index&=~1;
   if(k==22&&index<14)index|=1;
   invalidate();return;
  }
  int step=1;
  if(k==19)index-=step;
  if(k==20)index+=step;
  if(page<=1&&k==21)index&=~1;
  if(page<=1&&k==22)index|=1;
  index=(index+entries().length)%entries().length;invalidate();
 }
 void tile(Canvas c,float x,float y,float w,float h,float radius,int color){
  p.setColor(color);c.drawRoundRect(x,y,x+w,y+h,radius,radius,p);
 }
 void text(Canvas c,String s,float x,float y,float size,int color,boolean mono){
  p.setTypeface(mono?Typeface.MONOSPACE:Typeface.DEFAULT_BOLD);p.setFakeBoldText(mono);
  p.setTextSize(size);p.setColor(color);c.drawText(s,x,y,p);
 }
 void menu(Canvas c){
  c.drawColor(0x98000000);c.save();
  float scale=Math.min(getWidth()/1280f,getHeight()/720f);
  c.translate((getWidth()-1280*scale)/2,(getHeight()-720*scale)/2);c.scale(scale,scale);
  int pad=a.mobile&&page==0?120:0;
  tile(c,155-pad,46,970+2*pad,628,28,0xff653e29);tile(c,161-pad,52,958+2*pad,616,23,gold);
  tile(c,163-pad,54,954+2*pad,612,21,ink);
  int[] stripes={0xfff3cb62,0xff5ed6cf,0xff81cd6b,0xffdb719e,0xffeb7046};
  for(int i=0;i<5;i++)tile(c,205+i*12,89,11,32,1,stripes[i]);
  text(c,"TV Retrô LDZ",281,119,34,paper,false);
  text(c,new String[]{"MENU","CANAIS "+(index/10+1)+"/"+((a.names.length+9)/10),"APARELHO","AJUDA","CONTROLE"}[page],851,116,24,gold,true);
  tile(c,205,146,870,2,0,0xff544931);
  if(a.clock)text(c,time(),610,117,25,green,true);
  if(page==4){
   tile(c,206,195,294,294,15,Color.WHITE);
   if(qr!=null)c.drawBitmap(qr,null,new Rect(213,202,493,482),null);
   text(c,"Controle pelo celular",535,214,31,paper,false);
   text(c,"Conecte o celular à mesma rede da TV.",535,261,23,paper,false);
   text(c,"Leia o QR Code ou abra o endereço",535,299,23,paper,false);
   text(c,"e digite o código de quatro dígitos.",535,332,23,paper,false);
   text(c,qr==null?"Preparando…":address,535,383,23,gold,true);
   text(c,qr==null?"":code,535,450,56,green,true);
   text(c,"O código muda a cada 2 minutos.",535,487,20,gold,false);
   for(int j=0;j<2;j++){
    int x=205+j*442;
    tile(c,x,521,428,62,11,index==j?gold:0xff232c28);
    text(c,j==0?"Voltar":"Esquecer celular",x+27,560,23,index==j?ink:paper,false);
   }
  }else if(page==3){
   String[][] rows={{"↑  ↓   /   CH","Trocar de canal. Digite o número do canal."},{"←   /   →","Trocar aparelho  /  alternar tela cheia."},{"OK   /   VOLTAR","Abrir o menu. Use as setas e confirme com OK."},{"VOL + / −","Ajustar o som da TV. Mudo liga ou corta o som."},{"PLAY / PAUSA","Pausar ou voltar ao ponto atual da grade."},{"IMAGEM","Original preserva bordas. Preencher amplia o vídeo."},{"CELULAR","Na mesma rede, abra Controle pelo celular e leia"},{"","o QR Code. No celular, OK mostra o canal e a hora."},{"ZAPPING","Após 60 s fora, volte para ver outro vídeo."}};
   if(a.mobile)rows=new String[][]{
    {"TOQUE","Abra o menu ou toque em uma opção."},
    {"CIMA / BAIXO","Deslize para trocar de canal."},
    {"ESQUERDA","Deslize para trocar o modelo da TV."},
    {"DIREITA","Deslize para alternar a tela cheia."},
    {"CANAIS","Deslize na lista para mudar de página."},
    {"MINHA GRADE","Selecione seus canais favoritos."},
    {"ZAPPING","Após 60 s fora, volte para ver outro vídeo."},
    {"DESLIGAR","Toque na tela para ligar a TV novamente."},
    {"CONTROLE","Use outro celular na mesma rede Wi-Fi."}};
   for(int i=0;i<rows.length;i++){
    text(c,rows[i][0],207,196+i*46,21,gold,true);text(c,rows[i][1],440,196+i*46,23,paper,false);
   }
  }else{
   String[] labels=entries();
   String[] desc={"CH "+a.number(a.ch),a.years[a.model],a.full?"Sim":"Não",a.fill?"Preencher":"Original","QR Code",a.clock?"Ligado":"Desligado","Teclas",a.interior?"Interior":"Preto","▶ II","Espera",a.zap?"60 s":"Não","CH "+a.number(a.custom),"Player","OK","v"+Updates.version(a)};
   int first=page==1?index/10*10:0;
   for(int i=first;i<Math.min(labels.length,first+(page==1?10:15));i++){
    boolean focus=i==index;
    int x=205+(page==1?(i-first)/5*442:page==0?i%2*442:0),y=160+(page==1?i%5:page==0?i/2:i)*(page==0?56:80),w=page<=1?428:870;
    if(a.mobile){
     x=TouchMap.x(page,i);y=TouchMap.y(page,i);w=TouchMap.width(page);
     tile(c,x,y,w,TouchMap.height(page),11,focus?gold:0xff232c28);
     if(page==0){
      text(c,labels[i],x+19,y+37,28,focus?ink:paper,false);
      text(c,desc[i],x+19,y+68,22,focus?ink:gold,true);
     }else{
      text(c,labels[i],x+18,y+45,24,focus?ink:paper,false);
      if(page==1)text(c,a.number(i),x+w-50,y+45,22,focus?ink:gold,true);
     }
     continue;
    }
    tile(c,x,y,w,page==0?51:66,11,focus?gold:0xff232c28);
    tile(c,x+14,y+(page==0?12:17),5,30,2,focus?ink:0xff58876d);
    text(c,labels[i],x+33,y+(page==0?36:41),page==1?22:23,focus?ink:paper,false);
    String tag=page==0?desc[i]:page==1?"CH "+a.number(i):"";
    p.setTextAlign(Paint.Align.RIGHT);text(c,tag,x+w-20,y+(page==0?34:39),18,focus?ink:0xffafc8b9,true);p.setTextAlign(Paint.Align.LEFT);
   }
  }
  if(a.mobile){
   if(page==1){
    tile(c,205,587,414,64,12,0xff33423c);tile(c,647,587,428,64,12,gold);
    text(c,"Voltar",231,628,27,paper,false);
    text(c,index/10*10+10<a.names.length?"Próxima página  →":"←  Primeira página",680,628,26,ink,false);
   }else if(page==0)text(c,"Toque fora para voltar à TV",446,650,22,gold,false);
   else text(c,"←  Voltar ao menu",207,630,26,gold,false);
  }else text(c,page==3?"OK   Voltar ao menu":"SETAS   Navegar      OK   Escolher      VOLTAR   Retornar",207,630,20,gold,true);
  c.restore();
 }
 String time(){return DateFormat.format("HH:mm",System.currentTimeMillis()).toString();}
 @Override protected void onDraw(Canvas c){
  if(a.standby){
   c.save();c.translate(getWidth()/2f,getHeight()/2f);
   float k=Math.min(getWidth()/1280f,getHeight()/720f);c.scale(k,k);
   tile(c,-187,-51,374,102,22,0xee111714);
   tile(c,-174,-38,348,76,14,gold);
   p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(4);p.setColor(ink);
   c.drawArc(-129,-16,-97,16,-55,290,false,p);c.drawLine(-113,-20,-113,0,p);
   p.setStyle(Paint.Style.FILL);text(c,a.mobile?"Ligar TV":"OK   Ligar TV",-73,10,28,ink,false);c.restore();return;
  }
  if(page>=0)menu(c);
  if(page>=0||(!info&&!a.clock&&!volume))return;
  c.save();c.translate(a.box.getLeft(),a.box.getTop());c.scale(a.box.getWidth()/800f,a.box.getHeight()/600f); boolean wide=a.model==3||a.full; if(wide)c.scale(.78f,1f,400,300);
  p.setShadowLayer(4,2,3,Color.BLACK);
  if(a.clock)text(c,time(),wide?680:591,wide?126:83,52,green,true);
  if(info&&page<0){
   text(c,"CH "+a.number(a.ch),wide?-45:48,wide?126:83,52,green,true);

   if(!warning.isEmpty())text(c,warning,wide?-45:48,wide?171:133,26,green,true);
  }
  if(volume){
   float level=a.level()/(float)Math.max(1,a.audio.getStreamMaxVolume(3));
   float vx=wide?-45:47; text(c,"VOL",vx,533,42,green,true);text(c,""+a.level(),vx+439,533,36,green,true);
   for(int i=0;i<14;i++){
    p.setStyle(i<Math.round(level*14)?Paint.Style.FILL:Paint.Style.STROKE);p.setStrokeWidth(2);
    tile(c,vx+97+i*24,503,19,29,0,green);
   }
   p.setStyle(Paint.Style.FILL);
  }
  p.clearShadowLayer();c.restore();
 }
}






