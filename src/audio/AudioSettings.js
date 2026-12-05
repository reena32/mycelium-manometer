const key='mycelium-manometer:audio:v1';
export const defaults={muted:false,master:.65,effects:.75,ambient:.48};
export function validated(values){
  const result={...defaults,muted:values?.muted===true};
  for(const k of ['master','effects','ambient'])if(Number.isFinite(values?.[k]))result[k]=Math.max(0,Math.min(1,values[k]));
  return result;
}
export class AudioSettings{
  constructor(storage){
    this.values=validated();
    try{this.storage=storage===undefined?globalThis.localStorage:storage;
      const record=JSON.parse(this.storage?.getItem(key)??'null');
      if(record?.version===1)this.values=validated(record);
    }catch{}
  }
  set(name,value){
    this.values=validated({...this.values,[name]:value});
    try{this.storage?.setItem(key,JSON.stringify({version:1,...this.values}));}catch{}
  }
}
