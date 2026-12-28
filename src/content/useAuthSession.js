import {useEffect,useState} from 'react';
import {observeAuthSession} from './authSession';

export function useAuthSession(client) {
  const [state,setState] = useState({session:null,checking:Boolean(client),expired:false});
  useEffect(() => {
    if (!client) {setState({session:null,checking:false,expired:false});return;}
    return observeAuthSession(client,setState);
  },[client]);
  return state;
}
