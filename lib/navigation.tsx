import {lazy,Suspense,type ComponentType,type ReactNode,type AnchorHTMLAttributes} from 'react';
import {Link as RouterLink,useNavigate,useLocation} from 'react-router-dom';
export default function Link({href,children,...rest}:Omit<AnchorHTMLAttributes<HTMLAnchorElement>,'href'>&{href:string;children?:ReactNode}){return <RouterLink to={href} {...rest}>{children}</RouterLink>}
export function useRouter(){const n=useNavigate();return {push:(to:string)=>n(to),replace:(to:string)=>n(to,{replace:true}),back:()=>n(-1)}}
export function useSearchParams(){return new URLSearchParams(useLocation().search)}
export function dynamic<P extends object>(loader:()=>Promise<{default:ComponentType<P>}>,opts?:{ssr?:boolean;loading?:()=>ReactNode}){const Lazy=lazy(loader);return function Dynamic(props:P){return <Suspense fallback={opts?.loading?.()||null}><Lazy {...props}/></Suspense>}}
