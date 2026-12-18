// An additional browser cooldown; Firebase Authentication enforces service-side abuse limits.
export function loginLimiter(storage=localStorage,now=()=>Date.now()) {
  const windowMs=15*60*1000,limit=5;
  const read=()=>{try{return JSON.parse(storage.getItem('study-buddy-login-limit') || '{"count":0,"until":0}');}catch{return {count:0,until:0};}};
  const write=value=>{try{storage.setItem('study-buddy-login-limit',JSON.stringify(value));}catch{}};
  return {
    check() {const value=read();if(value.count>=limit && value.until>now()) throw new Error(`Too many failed sign-ins in this browser. Try again in ${Math.ceil((value.until-now())/60000)} minutes, or use password reset.`);},
    failed() {const old=read(),value=old.until>now()?old:{count:0,until:now()+windowMs};value.count++;write(value);return value.count;},
    reset() {write({count:0,until:0});}
  };
}
