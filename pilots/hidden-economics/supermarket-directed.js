import {
  drawMilk, drawProduct, drawShelf, drawAisle, drawShopper, drawCart,
  drawDisplay, drawPaper, text, at, path, ellipse, line
} from "./supermarket-paper-cutout.js";
import { smoothstep, lerp } from "../../core/runtime/motion.js";

const DURATION = 30;
const C = { paper:"#F4EBDD", ink:"#38282B", indigo:"#272849", terracotta:"#D76343", cream:"#FFF5D8", sage:"#A5AF9D", amber:"#F3AF45" };
const clamp = (v) => Math.max(0, Math.min(1, v));
const e = (a,b,t) => smoothstep(a,b,t);
const m = (a,b,t) => lerp(a,b,clamp(t));

function floorPlane(ctx,W,H) {
  const y=H*.39;
  path(ctx,`M0 ${y}Q${W*.5} ${y-25} ${W} ${y}L${W} ${H}L0 ${H}Z`,"#B6A17F",null);
  for(let i=0;i<8;i++){
    const yy=y+(H-y)*(i/8)**1.55;
    line(ctx,`M0 ${yy}Q${W*.5} ${yy-7} ${W} ${yy}`,"#8D806B45",1.2);
  }
}
function drawDestination(ctx,W,H,alpha=1){
  ctx.save();ctx.globalAlpha=alpha;
  drawShelf(ctx,W*.67,H*.37,W*.48,H*.27,311,false);
  at(ctx,W*.83,H*.40,.42,-.04,()=>drawMilk(ctx,0,0,1,0));
  ctx.restore();
}
function drawEntrance(ctx,W,H,t){
  drawAisle(ctx,W,H,t,true,0);
  // Entrance produce crates anchor the near-left foreground.
  path(ctx,`M-20 ${H*.66}L${W*.23} ${H*.62}L${W*.28} ${H*.82}L-20 ${H*.86}Z`,"#9B7658",C.ink,2);
  for(let i=0;i<5;i++) at(ctx,W*(.015+i*.045),H*(.62+(i%2)*.018),.62,0,()=>drawProduct(ctx,0,0,i,1,70+i));
  drawDestination(ctx,W,H,.96);
}
function drawRouteShelves(ctx,W,H,t,featured=false){
  drawAisle(ctx,W,H,t,true,t);
  // Near shelf edge creates an occluding foreground plane; products remain attached.
  drawShelf(ctx,-W*.18-t*18,H*.48,W*.58,H*.39,811,true);
  drawShelf(ctx,W*.70-t*8,H*.43,W*.55,H*.40,812,true);
  if(featured){
    const x=W*.77-t*8,y=H*.59;
    at(ctx,x,y,.70,0,()=>drawProduct(ctx,0,0,2,1,72));
    ellipse(ctx,x,y+8,42,57,"#F3AF4524",null);
  }
}
function drawEndcap(ctx,W,H,t){
  drawAisle(ctx,W,H,t*.15,true,t*.15);
  // The fixture is rooted to the right-hand gondola; its feet meet the floor plane.
  drawShelf(ctx,W*.47,H*.43,W*.62,H*.34,901,true);
  drawDisplay(ctx,W*.72,H*.60,.95,t);
  path(ctx,`M${W*.52} ${H*.72}L${W*.90} ${H*.72}L${W*.94} ${H*.79}L${W*.49} ${H*.79}Z`,"#6E5547",C.ink,1.5);
}
function drawDairy(ctx,W,H,t){
  floorPlane(ctx,W,H);
  const wall=ctx.createLinearGradient(0,0,0,H*.58);
  wall.addColorStop(0,"#E4D6BD");wall.addColorStop(1,"#C9B99F");
  ctx.fillStyle=wall;ctx.fillRect(0,0,W,H*.58);
  path(ctx,`M${W*.14} ${H*.22}Q${W*.55} ${H*.18} ${W*.94} ${H*.22}L${W*.94} ${H*.58}L${W*.14} ${H*.58}Z`,"#8D7665",C.ink,2);
  for(let i=0;i<4;i++){
    const x=W*(.22+i*.18);
    path(ctx,`M${x} ${H*.25}L${x+W*.13} ${H*.25}L${x+W*.13} ${H*.55}L${x} ${H*.55}Z`,"#B9D0C5",C.ink,1.3);
    for(let j=0;j<3;j++) at(ctx,x+W*.035+j*W*.035,H*.36,.25,0,()=>drawMilk(ctx,0,0,.72,0));
  }
  at(ctx,W*.76,H*.36,.60,0,()=>drawMilk(ctx,0,0,1,0));
}
function drawShopperCart(ctx,W,H,x,y,walk,scale=1,reach=0,turn=0,milk=false){
  drawShopper(ctx,x,y,scale,walk,reach,turn);
  drawCart(ctx,x+W*.096,y-3,scale*.72,walk,milk);
}
function drawPaperFloorRoute(ctx,W,H,alpha){
  ctx.save();ctx.globalAlpha=alpha;
  ctx.strokeStyle="#F7E7C7";ctx.lineWidth=12;ctx.lineCap="round";
  ctx.beginPath();ctx.moveTo(W*.13,H*.83);ctx.bezierCurveTo(W*.32,H*.76,W*.26,H*.58,W*.49,H*.55);ctx.bezierCurveTo(W*.68,H*.51,W*.58,H*.39,W*.83,H*.34);ctx.stroke();
  ctx.strokeStyle="#D76343";ctx.lineWidth=3;ctx.stroke();
  ctx.restore();
}

function shot01(ctx,stage,t,W,H){
  drawEntrance(ctx,W,H,t);
  const reveal=e(0,3.5,t);
  const shopperX=m(W*.36,W*.40,e(.2,2.2,t));
  drawShopperCart(ctx,W,H,shopperX,H*.76,0,1.18,0,0,false);
  // List is a tangible note in the left hand, not a floating title card.
  at(ctx,shopperX-W*.035,H*.57,.48,-.12,()=>{path(ctx,"M-22-31L20-29L22 32L-21 31Z",C.cream,C.ink,2);text(stage,"MILK",0,2,17,C.indigo,"center",36);});
  text(stage,"NEED MILK?",W*.5,H*.105,42,C.indigo,"center",W*.82);
  // Destination emphasis is a restrained light patch around the carton.
  ellipse(ctx,W*.83,H*.40,55,76,`rgba(243,175,69,${.08+.08*reveal})`,null);
}
function shot02(ctx,stage,t,W,H){
  const travel=e(0,4.3,t);
  drawRouteShelves(ctx,W,H,t*.8,false);
  const x=m(W*.30,W*.53,travel);
  drawShopperCart(ctx,W,H,x,H*.75,t*1.25,1.12,0,.02,false);
  text(stage,"PAST MORE SHELVES",W*.5,H*.11,36,C.indigo,"center",W*.9);
  // foreground shelf occlusion strengthens the tracking move.
  ctx.save();ctx.globalAlpha=.32;
  path(ctx,`M0 ${H*.49}L${W*.12} ${H*.45}L${W*.18} ${H*.77}L0 ${H*.82}Z`,"#76524B",C.ink,2);
  ctx.restore();
}
function shot03(ctx,stage,t,W,H){
  drawRouteShelves(ctx,W,H,0,true);
  const x=W*.35,y=H*.72;
  drawShopper(ctx,x,y,1.12,t*.25,0,e(0.9,1.5,t)*.08);
  drawCart(ctx,x+W*.15,y+H*.055,.78,t*.25,false);
  const look=e(.65,1.25,t)*(1-e(2.8,3.4,t));
  // Gaze line and package remain on the same shelf plane.
  line(ctx,`M${x+35} ${y-H*.10}Q${W*.57} ${H*.48} ${W*.76} ${H*.59}`,"#F3AF45B0",2.5);
  ellipse(ctx,W*.77,H*.59,55,70,`rgba(243,175,69,${.10+.16*look})`,null);
  text(stage,"A CHANCE TO NOTICE",W*.5,H*.11,35,C.indigo,"center",W*.9);
}
function shot04(ctx,stage,t,W,H){
  drawEndcap(ctx,W,H,t);
  const x=m(W*.22,W*.34,e(0,2,t));
  drawShopper(ctx,x,H*.76,.92,t*.5,0,.12);
  drawCart(ctx,x+W*.096,H*.75-3,.68,t*.5,false);


  text(stage,"PLACEMENT MATTERS",W*.5,H*.105,36,C.indigo,"center",W*.9);
}
function shot05(ctx,stage,t,W,H){
  drawEndcap(ctx,W,H,0);
  const consider=e(.45,1.25,t),turn=e(2.1,3.0,t);
  const x=W*.30+turn*W*.10;
  drawShopper(ctx,x,H*.75,.98,t*.08,0,.10+turn*.04);
  drawCart(ctx,x+W*.14,H*.81,.72,t*.08,false);
  // Hand lifts toward, but never touches, the featured item; it then lowers.
  const handY=H*.63- Math.sin(consider*Math.PI)*18;
  line(ctx,`M${x+26} ${H*.67}Q${x+48} ${H*.62} ${x+W*.035} ${handY}`,C.ink,5);
  ellipse(ctx,x+W*.035,handY,8,9,"#F2C6A8",C.ink,1.2);
  text(stage,"INFLUENCE ≠ CONTROL",W*.5,H*.11,34,C.indigo,"center",W*.92);
}
function shot06(ctx,stage,t,W,H){
  drawDairy(ctx,W,H,t);
  const arrive=e(0,.8,t),reach=e(.8,1.5,t)*(1-e(2.5,3.0,t)),lift=e(1.5,2.5,t),place=e(2.5,3.2,t);
  const x=W*.43,y=H*.75;
  drawShopper(ctx,x,y,1.05,t*.08,reach,0);
  drawCart(ctx,x+W*.15,y+H*.045,.82,t*.08,place>.4);
  const handX=x+64,handY=y-40,basketX=x+W*.096,basketY=y-20;
  const cartonX=lift<1?m(W*.76,handX,lift):m(handX,basketX,place),cartonY=lift<1?m(H*.36,handY,lift):m(handY,basketY,place);
  at(ctx,cartonX,cartonY,.55,-.04*lift,()=>drawMilk(ctx,0,0,1,0));
  if(t>3.5) drawPaperFloorRoute(ctx,W,H,e(3.5,5.1,t));
  text(stage,"NOTICE THE PATH",W*.5,H*.105,38,C.indigo,"center",W*.88);
}

function renderShot(ctx,stage,time,W,H){
  const starts=[0,4.2,8.5,13.5,18.5,24];
  const ends=[4.2,8.5,13.5,18.5,24,30];
  const index=Math.min(5,starts.findIndex((s,i)=>time>=s&&time<ends[i])<0?5:starts.findIndex((s,i)=>time>=s&&time<ends[i]));
  const local=time-starts[index],P=stage.isPortrait;
  ctx.save();ctx.clearRect(0,0,W,H);
  stage.useCamera({zoom:1+([.014,.012,.018,.018,.008,.012][index])*e(0,ends[index]-starts[index],local),x:index===1?m(-12,12,local/(ends[index]-starts[index])):0,t:time},()=>{
    if(index===0)shot01(ctx,stage,local,W,H);
    else if(index===1)shot02(ctx,stage,local,W,H);
    else if(index===2)shot03(ctx,stage,local,W,H);
    else if(index===3)shot04(ctx,stage,local,W,H);
    else if(index===4)shot05(ctx,stage,local,W,H);
    else shot06(ctx,stage,local,W,H);
    drawPaper(ctx,W,H,.20);
  });
  ctx.restore();
}

export function createSupermarketPaperCutout(stage){
  const narration="Need milk? In some supermarkets, the dairy aisle is near the back. That means a quick trip can take you past rows of other products first. And that route matters. Every shelf is another chance for something to catch your eye. End-of-aisle displays are especially visible, and research finds their position can affect sales. But the layout doesn't control your choices. It creates opportunities. So next time you go in for one thing, notice the path the store takes you on.";
  const events=[{t:2.4,sfx:"paper_flip"},{t:4.25,sfx:"whoosh"},{t:9.5,sfx:"paper_flip"},{t:13.55,sfx:"whoosh"},{t:20.8,sfx:"soft_pop"},{t:27.3,sfx:"chime"}];
  stage.meta.duration=DURATION;
  stage.meta.id="why-supermarkets-put-milk-at-the-back";
  stage.meta.title="Why Supermarkets Put Milk at the Back";
  stage.meta.narration=narration;
  stage.meta.lang="en";stage.meta.bgm="minimal_pad";stage.meta.events=events;
  stage.meta.chapters=[{title:"The destination",start:0,end:4.2},{title:"The route",start:4.2,end:13.5},{title:"The display",start:13.5,end:18.5},{title:"Your choice",start:18.5,end:30}];
  window.DUR=DURATION;window.EV=events;
  stage.start(time=>{
    renderShot(stage.ctx,stage,time,stage.W,stage.H);
    stage.drawCaptions(time,stage.meta.captions,{bg:"rgba(56,40,43,.82)",accent:C.amber,color:C.cream,size:stage.isPortrait?28:25,y:stage.safe.bottom-(stage.isPortrait?68:38)});
    stage.drawChapterRail(time,stage.meta.chapters,{accent:C.terracotta,height:5});
  });
  window.READY=true;
  return {duration:DURATION,draw:t=>renderShot(stage.ctx,stage,t,stage.W,stage.H)};
}
