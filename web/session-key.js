// Private closure only: never persisted, rendered, logged, or included in planner state.
export function sessionKey(currentUser) {
  let key='',owner='';
  const clear=()=>{key='';owner='';};
  return {
    clear,
    connected(){if(currentUser()?.uid!==owner) clear();return Boolean(key);},
    put(value,uid){if(currentUser()?.uid!==uid) throw new Error('Sign-in changed. Connect your key again.');key=value;owner=uid;},
    get(){if(!this.connected()) throw new Error('Connect your own Gemini key in Settings first.');return key;}
  };
}
