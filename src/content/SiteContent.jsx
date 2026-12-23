import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { defaultContent, mergeContent } from './defaults';
import { supabase } from './supabase';

const ContentContext = createContext(null);
export function SiteContentProvider({ children }) {
  const [content, setContent] = useState(defaultContent);
  const [loading, setLoading] = useState(Boolean(supabase));
  useEffect(() => {
    let active = true;
    if (supabase) supabase.from('site_content').select('data').eq('id','published').maybeSingle().then(({data, error}) => {
      if (!active) return;
      if (!error && data?.data) setContent(mergeContent(data.data));
      setLoading(false);
    });
    return () => { active = false; };
  }, []);
  const context = useMemo(() => ({ content, setContent, loading, value: id => content.values[id] ?? '' }), [content,loading]);
  return <ContentContext.Provider value={context}>{children}</ContentContext.Provider>;
}
export function useSiteContent() { const context = useContext(ContentContext); if (!context) throw new Error('SiteContentProvider missing'); return context; }
