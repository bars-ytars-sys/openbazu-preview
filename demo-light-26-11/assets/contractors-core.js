/* Общее состояние двух демонстрационных витрин. Сервер применяет те же правила. */
(function(host){
  'use strict';
  // Тестовые суммы в копейках. У ранее созданных заказов без plan сохраняются обе витрины.
  const amount=1000000;
  const price=plan=>plan==='obrf'?500000:amount;
  const includesSite=(s,side)=>side===0||s.plan!=='obrf';
  const types=['Строительство домов','Инженерные сети','Благоустройство'];
  const areas=['Московская область','Тверская область','Калужская область'];
  const names=['Открытьбазу.рф','Биржа земли'];
  const empty=()=>({version:0,listing:null,until:0,visible:false,order:null,events:[],history:[]});
  const visible=(s,now=Date.now())=>Boolean(s.listing && s.visible && s.until>now);
  const pending=s=>s.order?.status==='pending';
  function month(now){
    const shift=3*3600000, date=new Date(now+shift), day=date.getUTCDate();
    date.setUTCMonth(date.getUTCMonth()+1,1);
    const last=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate();
    date.setUTCDate(Math.min(day,last));
    return date.getTime()-shift;
  }
  function check(condition,message='Обновите данные и повторите действие.'){
    if(!condition)throw Error(message);
  }
  function clean(value){
    const field=(k,len)=>{
      const v=String(value?.[k]??'').trim();
      check(v && v.length<=len,'Проверьте поля карточки.');
      return v;
    };
    const row={id:3,company:field('company',45),work:field('work',160),service:field('service',70),region:field('region',70),mail:field('mail',90)};
    check(types.includes(row.service)&&areas.includes(row.region),'Выберите услугу и регион.');
    check(/^[\w.+-]+@example\.(org|net|com)$/i.test(row.mail),'Используйте тестовый адрес, например dom@example.org.');
    return row;
  }
  // Версия защищает от перезаписи чужой правки, номер заказа сохраняется до подтверждения.
  function apply(state,event,now=Date.now()){
    const s=structuredClone(state);
    const {type,id,source,kind}=event;
    if(type==='signal'){
      check([0,1,2,3].includes(id)&&[0,1].includes(source)&&['contact','reply','view'].includes(kind));
      check(id!==3||(visible(s,now)&&includesSite(s,source)),'Срок размещения закончился или объявление снято.');
      check(/^[a-z0-9-]{10,50}$/i.test(event.uid));
      if(s.events.some(e=>e.uid===event.uid || (kind==='reply'&&e.kind===kind&&id===e.id&&e.source===source)))return s;
      s.events.push({time:now,uid:event.uid,source,id,kind});
      return s;
    }
    if(type==='resolve'){
      if(s.history.some(o=>o.id===id))return s;
      check(pending(s)&&s.order.id===id&&event.amount===s.order.amount&&s.order.amount===price(s.order.plan),'Не совпадают номер или сумма заказа.');
      const status=event.status;
      check(['cancelled','rejected','paid'].includes(status),'Нет подтверждения. Обновите статус оплаты.');
      if(status==='paid'){
        s.listing=s.order.data;
        s.plan=s.order.plan||'both';
        s.until=month(Math.max(now,s.until));
        s.visible=true;
      }
      s.order={...s.order,status,completed:now,until:s.until};
      s.history.push({id,status,at:now,amount:s.order.amount,plan:s.order.plan||'both',until:s.until});
      s.version++;
      return s;
    }
    check(event.version===s.version,'Карточка изменилась в другом окне. Проверьте актуальные данные.');
    check(!pending(s),'Сначала завершите открытый заказ.');
    if(type==='begin'){
      check(/^[a-zA-Z0-9-]{10,36}$/.test(id)&&!s.history.some(o=>o.id===id));
      check(Boolean(event.renew)===Boolean(s.listing));
      const data=s.listing||clean(event.row);
      const plan=s.listing?(s.plan||'both'):(event.row?.plan??'both');
      check(['obrf','both'].includes(plan),'Выберите площадку для размещения.');
      s.order={id,amount:price(plan),plan,status:'pending',data,created:now,renew:!!s.listing};
    }else{
      check(s.listing);
      if(type==='edit')s.listing=clean(event.row);
      else if(type==='visibility'){
        check(s.until>now&&typeof event.show==='boolean','Размещение истекло. Сначала продлите его.');
        s.visible=event.show;
      }else if(type==='expire'){s.until=now;s.visible=false}
      else throw Error('Неизвестное действие.');
    }
    s.version++;
    return s;
  }
  const api={apply,empty,visible,pending,types,areas,names,amount,month,price,includesSite};
  if(typeof module==='object'&&module.exports)module.exports=api;else host.TradeDemo=api;
})(globalThis);
