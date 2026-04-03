import { useSearchParams } from 'react-router-dom';

export function useAffiliateLink(basePath: string) {
  const [searchParams] = useSearchParams();
  const urlRef = searchParams.get('ref');
  let localRef = null;
  try {
    localRef = typeof window !== 'undefined' ? localStorage.getItem('affiliateRef') : null;
  } catch (e) {
    console.warn('LocalStorage access denied in useAffiliateLink:', e);
  }
  
  console.log('useAffiliateLink debug:', { basePath, urlRef, localRef });
  
  const activeRef = urlRef || localRef;
  
  if (!activeRef) return basePath;
  
  const separator = basePath.includes('?') ? '&' : '?';
  return `${basePath}${separator}ref=${activeRef}`;
}
