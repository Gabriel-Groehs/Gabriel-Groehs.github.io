/* Um disparo só vira ocorrência quando há observação ou a chamada é concluída. */
window.MTAOcorrencias = (() => {
  "use strict";

  function mount(police){
    const world=police.w,events=[];
    let last=null;
    const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
    function canSee(observer,point,limit){
      return distance(observer,point)<limit&&Math.abs(observer.y-point.y)<3.8&&police.clearLine(observer,point);
    }

    function observed(point,type){
      if(type==="hitCop"&&police.cops.some(car=>canSee(car.pos,point,38)))return true;
      const patrol=window.MTAVida?.streetPolice;
      return police.cops.some(car=>car.driver==="cop"&&!car.dead&&canSee(car.pos,point,38))
        ||[...(patrol?.officers??[]),...(patrol?.special??[])].some(person=>person.state!=="down"&&canSee(person.pos,point,31));
    }

    function caller(point,people){
      let best=null,range=47;
      for(const p of people){
        if(!p.H?.parts?.elR||p.streetOfficer||p.vidaGang||p.reportCall||p.state==="down"||p.state==="detained"||p.state==="netted")continue;
        const gap=distance(p.pos,point);
        if(gap<4.2||gap>=range||!canSee(p.pos,point,range))continue;
        best=p;range=gap;
      }
      return best;
    }

    function endCall(event){
      const {witness,phone,original,pose}=event;
      if(phone)phone.removeFromParent();
      if(witness.H.pose===pose)witness.H.pose=original;
      witness.reportCall=false;
    }

    function note(type){
      const {player,traffic}=world;
      if(!traffic||world.locations?.city.jail?.detained||player.mode==="dead"||police.cool>0)return;
      const point=player.pos.clone(),time=police.t;
      const group=type==="shoot"||type==="hitCop"?"disparo":type;
      if(last&&last.group===group&&time-last.time<4.1&&distance(last.point,point)<37)return;
      if(observed(point,type)){
        last={group,time,point};
        police.confirmIncident(true);return;
      }
      const witness=caller(point,traffic.allPeds());
      if(!witness)return;
      last={group,time,point};
      if(events.length>=3)return;
      const original=witness.H.pose,phone=world.reportPhone(witness.H);
      witness.reportCall=true;
      const pose=(dt,options)=>{
        original.call(witness.H,dt,options);
        if(witness.state==="down"||witness.state==="detained")return;
        const {shR,elR}=witness.H.parts;
        shR.rotation.x=-.86;shR.rotation.z=-.42;
        elR.rotation.x=-1.42;elR.rotation.z=.58;
      };
      witness.H.pose=pose;
      events.push({witness,phone,original,pose,due:time+12+(events.length*.7)});
      world.hud.msg("Uma testemunha está ligando para a polícia.",2.5);
    }

    function update(){
      if(!events.length)return;
      const time=police.t;
      for(let i=events.length-1;i>=0;i--){
        const event=events[i],p=event.witness;
        const interrupted=p.state==="down"||p.state==="detained"||p.state==="netted";
        if(!interrupted&&time<event.due)continue;
        events.splice(i,1);endCall(event);
        if(!interrupted)police.confirmIncident(false);
      }
    }

    function clear(){
      for(const event of events)endCall(event);
      events.length=0;last=null;
    }

    return {note,update,clear,get pending(){return events.length;}};
  }
  return Object.freeze({mount});
})();
