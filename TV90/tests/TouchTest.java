package br.ldz.tvretro;
class TouchTest {
 static void check(int page,int selected,int w,int h,int x,int y,int expected){
  float s=Math.min(w/1280f,h/720f);
  int got=TouchMap.hit(page,selected,w/2f+(x-640)*s,h/2f+(y-360)*s,w,h);
  if(got!=expected)throw new AssertionError(page+" "+expected+" got "+got);
 }
 public static void main(String[] args){
  for(int[] dim:new int[][]{{1280,720},{1920,1080},{2400,1080},{2340,1080},{1600,720},{1024,768}}){
   int w=dim[0],h=dim[1];
   for(int page=0;page<3;page++){
    for(int i=0;i<(page==0?15:page==1?100:4);i++){
     int x=TouchMap.x(page,i),y=TouchMap.y(page,i);
     for(int d:new int[]{3,50,97})check(page,i/10*10,w,h,x+TouchMap.width(page)*d/100,y+TouchMap.height(page)*d/100,i);
    }
   }
   check(1,0,w,h,810,624,TouchMap.NEXT);check(1,10,w,h,240,624,TouchMap.BACK);
   check(3,0,w,h,350,300,TouchMap.BACK);check(4,0,w,h,241,548,0);check(4,0,w,h,800,548,1);
   System.out.println("OK "+w+"x"+h);
  }
 }
}
