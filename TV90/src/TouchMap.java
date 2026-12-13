package br.ldz.tvretro;

// Viewport coordinates shared by the canvas and its touch targets.
final class TouchMap {
 static final int BACK=-2, NEXT=-3, NONE=-1;
 static float scale(int w,int h){return Math.min(w/1280f,h/720f);}
 static int x(int page,int i){
  if(page==0)return 58+i%3*391;
  if(page==1)return 205+(i%10)/5*442;
  return 205;
 }
 static int y(int page,int i){
  if(page==0)return 148+i/3*96;
  return 160+(page==1?i%5:i)*80;
 }
 static int width(int page){return page==0?381:page==1?428:870;}
 static int height(int page){return page==0?88:72;}
 static int hit(int page,int selected,float sx,float sy,int w,int h){
  float k=scale(w,h);
  if(k<=0)return NONE;
  float px=(sx-w/2f)/k+640,py=(sy-h/2f)/k+360;
  if(page==3)return BACK;
  if(py>=584&&page==1&&px>=640)return NEXT;
  if(py>=626||(page!=0&&py>=584)||py<140)return BACK;
  if(page==4)return py>=506&&py<=584&&px>=675&&px<=1080?1:py>=506&&py<=584?0:NONE;
  int first=page==1?selected/10*10:0;
  int count=page==0?14:page==1?10:4;
  for(int i=first;i<first+count;i++)
   if(px>=x(page,i)&&px<x(page,i)+width(page)&&py>=y(page,i)&&py<y(page,i)+height(page))return i;
  return NONE;
 }
}
