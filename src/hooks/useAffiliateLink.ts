import { useSearchParams } from 'react-router-dom';

export function useAffiliateLink(basePath: string) {
  const [searchParams] = useSearchParams();
  const urlRef = searchParams.get('ref');
  const localRef = typeof window !== 'undefined' ? localStorage.getItem('affiliateRef') : null;
  
  const activeRef = urlRef || localRef;
  
  if (!activeRef) return basePath;
  
  const separator = basePath.includes('?') ? '&' : '?';
  return `${basePath}${separator}ref=${activeRef}`;
}
