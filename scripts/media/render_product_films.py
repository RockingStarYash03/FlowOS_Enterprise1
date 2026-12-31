"""Render original explanatory motion-design product films (no live model results).
Requires Pillow, NumPy and FFmpeg. Optional score is an original licensed/generated WAV.
All scenes and the accessible website transcript share product-films.json.
"""
import argparse
import json
import math
from pathlib import Path
import subprocess
import tempfile

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT=Path(__file__).resolve().parents[2]
PUBLIC=ROOT/"apps/website/public"
FILMS=json.loads((ROOT/"apps/website/src/lib/product-films.json").read_text())
W,H,FPS=1280,720,24
INK="#153367"; MUTED="#516487"; BLUE="#315ce3"; VIOLET="#805ce1"; TEAL="#078b89"
COLORS=[BLUE,VIOLET,TEAL]
FONT_DIR=Path("/usr/share/fonts/truetype/open-sans")
FONTS={}
def font(size,weight="regular"):
    key=(size,weight)
    if key not in FONTS:
        file={"regular":"OpenSans-Regular.ttf","bold":"OpenSans-Bold.ttf","heavy":"OpenSans-ExtraBold.ttf","semi":"OpenSans-Semibold.ttf"}[weight]
        FONTS[key]=ImageFont.truetype(str(FONT_DIR/file),size)
    return FONTS[key]

def rgb(h):return tuple(int(h[i:i+2],16) for i in (1,3,5))
def ease(v):v=max(0,min(1,v));return 1-(1-v)**3
def rounded(d,box,r,fill,outline=None,width=1):d.rounded_rectangle(box,radius=r,fill=fill,outline=outline,width=width)
def wrap(s,f,maxw):
    lines=[];cur=""
    for w in s.split():
        n=(cur+" "+w).strip()
        if f.getlength(n)>maxw and cur:lines.append(cur);cur=w
        else:cur=n
    if cur:lines.append(cur)
    return lines
def typeset(d,x,y,s,f,color,maxw,leading):
    for line in wrap(s,f,maxw):
        d.text((x,y),line,font=f,fill=color,anchor="lt")
        y+=leading
    return y
def crop(im,size):return ImageOps.fit(im,size,method=Image.Resampling.LANCZOS,centering=(.5,.5))
def masked_picture(im,size,radius):
    im=crop(im,size).convert("RGBA");mask=Image.new("L",size,0)
    ImageDraw.Draw(mask).rounded_rectangle((0,0,size[0]-1,size[1]-1),radius,fill=255)
    im.putalpha(mask);return im
def background(dark=False,tone=0):
    yy,xx=np.mgrid[0:H,0:W];xx=xx/W;yy=yy/H
    if dark:
        arr=np.broadcast_to(np.array([17,37,83]),(H,W,3)).astype(float).copy()
        a=np.exp(-((xx-.79)**2+(yy-.20)**2)*4.5)[...,None]
        b=np.exp(-((xx-.8)**2+(yy-.95)**2)*7)[...,None]
        arr=arr*(1-a*.48)+np.array([75,56,163])*a*.48
        arr=arr*(1-b*.55)+np.array([23,113,125])*b*.55
    else:
        arr=np.broadcast_to(np.array([248,250,255]),(H,W,3)).astype(float).copy()
        a=np.exp(-((xx-.81)**2+(yy-.1)**2)*6)[...,None]
        b=np.exp(-((xx-.84)**2+(yy-.86)**2)*8)[...,None]
        tint=np.array([[221,227,255],[233,221,255],[217,241,248]][tone%3])
        arr=arr*(1-a*.85)+tint*a*.85
        arr=arr*(1-b*.72)+np.array([219,250,244])*b*.72
    return Image.fromarray(arr.astype(np.uint8),"RGB")

hero=Image.open(PUBLIC/"brand/spectrum-architecture.webp").convert("RGB")
team=Image.open(ROOT/"scripts/media/research-team.webp").convert("RGB")
# Small per-scene textures are kept fully explanatory, not simulated measurements.
def logo(im,d,dark):
    rounded(d,(54,43,106,95),14,"#5365de")
    d.line([(67,76),(77,66),(84,73),(94,59)],fill="white",width=4,joint="curve")
    d.ellipse((90,55,98,63),fill="white")
    d.text((120,46),"FlowOS",font=font(30,"heavy"),fill="white" if dark else INK,anchor="lt")
    d.text((122,80),"E N T E R P R I S E",font=font(10,"semi"),fill="#b7caec" if dark else MUTED,anchor="lt")
def icon(d,center,kind,c):
    x,y=center
    if kind in ("books","monitor"):
        for j,ht in enumerate((18,32,25)):
            rounded(d,(x-17+j*13,y+17-ht,x-8+j*13,y+17),3,c)
    elif kind in ("models","lineage"):
        for dy in (-13,0,13):
            d.line([(x-18,y+dy),(x,y+dy-8),(x+18,y+dy),(x,y+dy+8),(x-18,y+dy)],fill=c,width=3,joint="curve")
    elif kind in ("identity","roles","governance"):
        d.line([(x,y-20),(x+17,y-13),(x+14,y+7),(x,y+20),(x-14,y+7),(x-17,y-13),(x,y-20)],fill=c,width=3,joint="curve")
        d.line([(x-8,y),(x-2,y+6),(x+9,y-7)],fill=c,width=3,joint="curve")
    else:
        d.ellipse((x-17,y-17,x+17,y+17),outline=c,width=3);d.line([(x-8,y),(x-2,y+6),(x+9,y-7)],fill=c,width=3,joint="curve")

def visual_panel(scene,film_idx,scene_idx,dark):
    kind=scene["kind"]
    panel=Image.new("RGBA",(616,480),(0,0,0,0));d=ImageDraw.Draw(panel)
    if kind in ("hero","team","end"):
        src=team if kind=="team" else hero
        picture=masked_picture(src,(606,470),28);panel.alpha_composite(picture,(5,5))
        d=ImageDraw.Draw(panel);rounded(d,(20,392,596,449),16,"#f9fcff")
        d.ellipse((39,414,51,426),fill="#0aafa7")
        d.text((64,410), "People, data and research" if kind=="team" else "Data · Models · Evidence · Governance",font=font(19,"bold"),fill=INK,anchor="lt")
        return panel
    rounded(d,(5,5,610,475),28,"#ffffff","#dce6fa",2)
    rounded(d,(23,23,592,68),12,"#edf2ff")
    d.ellipse((37,41,46,50),fill=BLUE);d.ellipse((53,41,62,50),fill=VIOLET);d.ellipse((69,41,78,50),fill=TEAL)
    d.text((90,35),"FlowOS research workspace",font=font(16,"bold"),fill=INK,anchor="lt")
    d.text((574,39),"Illustrative",font=font(12,"semi"),fill=MUTED,anchor="rt")
    titles={"books":"Research books","models":"ML intelligence","lineage":"Data intelligence","inference":"Research inference","identity":"Identity verification","roles":"Organization access","monitor":"MLOps monitor","governance":"Release governance"}
    d.text((35,89),titles[kind],font=font(28,"heavy"),fill=INK,anchor="lt")
    if kind=="books":
        for i,label in enumerate(scene["labels"]):
            x=35+i*183; c=COLORS[i]; tint=["#edf2ff","#f1ebff","#e4f8f5"][i]
            rounded(d,(x,144,x+174,368),16,tint)
            rounded(d,(x+16,162,x+66,212),13,"#ffffff");icon(d,(x+41,187),kind,c)
            typeset(d,x+16,235,label,font(22,"heavy"),INK,148,29)
            typeset(d,x+16,300,"Book-specific evaluation",font(13,"semi"),MUTED,143,19)
    else:
        for i,label in enumerate(scene["labels"]):
            y=143+i*88;c=COLORS[i]; tint=["#edf2ff","#f1ebff","#e4f8f5"][i]
            rounded(d,(35,y,581,y+75),15,tint)
            rounded(d,(48,y+12,100,y+64),13,"#ffffff");icon(d,(74,y+38),kind,c)
            d.text((115,y+23),label,font=font(20,"bold"),fill=INK,anchor="lt")
            d.line([(550,y+36),(560,y+36),(555,y+31),(560,y+36),(555,y+41)],fill=c,width=2)
    rounded(d,(35,416,581,451),9,"#f5f8fe")
    d.text((50,425),"Research only  ·  No live trading",font=font(13,"semi"),fill="#176c72",anchor="lt")
    return panel

def scene_frames(scene,fi,si):
    dark=si in (3,4) if fi==0 else si in (2,4)
    bg=background(dark,(si+fi)%3)
    dd=ImageDraw.Draw(bg)
    # quiet brand grid, top and bottom rules
    line="#ffffff" if not dark else "#2d4a76"
    dd.line((54,111,1226,111),fill=line,width=2)
    logo(bg,dd,dark)
    dd.text((1225,61), "PRODUCT OVERVIEW" if fi==0 else "ENTERPRISE & TRUST",font=font(14,"bold"),fill="#c1d3ff" if dark else "#4262b7",anchor="rt")
    dd.line((54,658,1226,658),fill="#cedaf2" if not dark else "#4a6292",width=1)
    dd.text((54,676),"LOCAL RESEARCH RELEASE   /   SHADOW_ONLY",font=font(12,"semi"),fill="#b7c9ed" if dark else "#65799a",anchor="lt")
    # Prepare separate layers for eased movement and entrance.
    copy=Image.new("RGBA",(570,490),(0,0,0,0));d=ImageDraw.Draw(copy)
    ink="#ffffff" if dark else INK; muted="#e0e9ff" if dark else MUTED; accent="#a2d9ff" if dark else BLUE
    d.text((1,3),f"{si+1:02d}  /  {['DISCOVER','RESEARCH','MODELS','DATA','INFERENCE','CONNECT'][si] if fi==0 else ['DISCOVER','IDENTITY','ACCESS','OPERATIONS','VALIDATION','CONNECT'][si]}",font=font(15,"bold"),fill=accent,anchor="lt")
    y=typeset(d,0,42,scene["title"],font(52,"heavy"),ink,545,60)
    y=typeset(d,2,y+24,scene["body"],font(24,"regular"),muted,520,35)
    if si==5:
        rounded(d,(1,y+25,332,y+83),14,"#3e61de")
        d.text((24,y+42),"Request a demo",font=font(22,"bold"),fill="#ffffff",anchor="lt")
        d.line([(290,y+54),(309,y+54),(302,y+47),(309,y+54),(302,y+61)],fill="white",width=3)
    else:
        d.line((1,y+25,115,y+25),fill="#68c4d7" if dark else VIOLET,width=5)
    panel=visual_panel(scene,fi,si,dark)
    for frame in range(FPS*10):
        t=frame/FPS
        im=bg.copy();draw=ImageDraw.Draw(im)
        # slow orbital accent and segmented timeline.
        alpha=ease((t+.16)/1.0)
        motion=round(17*(1-alpha))
        drift=round(4*math.sin(t*0.6))
        orbit_c="#b0c5f5" if not dark else "#536b9c"
        draw.ellipse((654,127-motion,1245,626-motion),outline=orbit_c,width=1)
        draw.ellipse((735,150+motion,1264,620+motion),outline=orbit_c,width=1)
        im.paste(copy,(55-motion,175+motion//2),copy)
        pos=(610+round(24*(1-alpha)),140-motion//2+drift)
        im.paste(panel,pos,panel)
        draw=ImageDraw.Draw(im)
        # Focus follows the three actual capabilities, not a simulated financial score.
        if scene["kind"] not in ("hero","team","end") and t>=1.1:
            k=min(2,int((t-1.1)/2.85))
            pulse=2+round(1.5*(1+math.sin((t-1.1)*2.4)))
            c=COLORS[k];px,py=pos
            if scene["kind"]=="books":
                x=35+k*183
                rounded(draw,(px+x-2,py+142,px+x+176,py+370),17,None,c,pulse)
            else:
                y=143+k*88
                rounded(draw,(px+33,py+y-2,px+583,py+y+77),16,None,c,pulse)
        for j in range(6):
            x=970+j*43
            rounded(draw,(x,677,x+33,682),2,"#9eb2ee" if dark else "#cbd8f5")
            if j<si:rounded(draw,(x,677,x+33,682),2,"#84e6d0" if dark else "#4471dd")
            elif j==si:rounded(draw,(x,677,x+max(2,int(33*t/10)),682),2,"#84e6d0" if dark else "#4471dd")
        yield im

def render(out,score=None):
    out.mkdir(parents=True,exist_ok=True)
    for fi,film in enumerate(FILMS):
        with tempfile.TemporaryDirectory() as td:
            path=Path(td)/"video.mp4"
            args=["ffmpeg","-hide_banner","-loglevel","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}","-r",str(FPS),"-i","-","-an","-c:v","libx264","-preset","fast","-crf","25","-pix_fmt","yuv420p","-threads","4","-movflags","+faststart",str(path)]
            proc=subprocess.Popen(args,stdin=subprocess.PIPE)
            last=None
            for si,scene in enumerate(film["scenes"]):
                print(f"{film['id']}: scene {si+1}/6",flush=True)
                previous=last
                for n,frame in enumerate(scene_frames(scene,fi,si)):
                    if previous is not None and n<12:frame=Image.blend(previous,frame,ease(n/12))
                    last=frame
                    if si==0 and n==FPS*2:frame.save(out/(film["id"]+".webp"),quality=91)
                    proc.stdin.write(frame.tobytes())
            proc.stdin.close()
            if proc.wait():raise RuntimeError("ffmpeg rejected video")
            dest=out/(film["id"]+".mp4")
            if score:
                subprocess.run(["ffmpeg","-v","error","-y","-i",str(path),"-ss",str(fi*60),"-i",str(score),"-t","60","-map","0:v:0","-map","1:a:0","-c:v","copy","-af","loudnorm=I=-18:LRA=9:TP=-2,afade=t=in:d=0.5,afade=t=out:st=58.7:d=1.3","-c:a","aac","-ar","48000","-b:a","128k","-movflags","+faststart",str(dest)],check=True)
            else:path.replace(dest)
            print(f"Rendered {dest}",flush=True)
if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--score",type=Path)
    p.add_argument("--output",type=Path,default=PUBLIC/"films")
    a=p.parse_args();render(a.output,a.score)
