import {Activity,Plane,PlaneTakeoff,PlaneLanding,MapPin,Layers,Scan,Route,Box,Map,CloudLightning,Wind,BookOpen,ChartNoAxesCombined,Navigation,LocateFixed,Plus,Minus,RotateCcw,Pause,Play,SkipBack,SkipForward,ChevronDown,ChevronRight,ChevronLeft,ArrowUpRight,Download,Share2,X,Clock3,Timer,Radio,RadioTower,ArrowDownRight,ArrowUpDown,Gauge,Compass,Crosshair,Maximize,Minimize,Check,Info,TriangleAlert,Mountain,MousePointer2,Sun,Eye,ExternalLink,SquareStack,Search,MapPinned,RefreshCw,MessageSquare,Focus,VolumeX,AudioLines,FileText,Satellite,CalendarDays,ArrowRight,Settings2,PanelRightClose,PanelRightOpen,View,CloudRain,Clapperboard} from 'lucide'
export const icons={Activity,Plane,PlaneTakeoff,PlaneLanding,MapPin,Layers,Scan,Route,Box,Map,CloudLightning,Wind,BookOpen,ChartNoAxesCombined,Navigation,LocateFixed,Plus,Minus,RotateCcw,Pause,Play,SkipBack,SkipForward,ChevronDown,ChevronRight,ChevronLeft,ArrowUpRight,Download,Share2,X,Clock3,Timer,Radio,RadioTower,ArrowDownRight,ArrowUpDown,Gauge,Compass,Crosshair,Maximize,Minimize,Check,Info,TriangleAlert,Mountain,MousePointer2,Sun,Eye,ExternalLink,SquareStack,Search,MapPinned,RefreshCw,MessageSquare,Focus,VolumeX,AudioLines,FileText,Satellite,CalendarDays,ArrowRight,Settings2,PanelRightClose,PanelRightOpen,View,CloudRain,Clapperboard}
export function icon(key,size=16){
 return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[key].map(([tag,at])=>'<'+tag+' '+Object.entries(at).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>'
}
export const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)]
export const link=(url,title)=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+title+icon('ArrowUpRight',13)+'</a>'
// fmt() writes a hyphen, which is short and easy to miss before a figure.
export const minus=v=>typeof v==='string'?v.replace(/(^|[\s(/])-(?=\d)/g,'$1−'):v
export const kv=(a,b)=>'<div class="kv"><span>'+a+'</span><b>'+minus(b)+'</b></div>'
export const warn=(s)=>'<div class="warn">'+icon('Info',15)+'<span>'+s+'</span></div>'
export const row=(name,value)=>'<div class="stat"><label>'+name+'</label><strong>'+value+'</strong></div>'
export const sourceLink=(id,label='Sources & method')=>'<button class="text-link" data-source="'+id+'">'+label+icon('ArrowUpRight',14)+'</button>'
export const pages=[['flight','Flight replay','Route'],['fragments','Fragments','SquareStack'],['weather','Weather','CloudLightning'],['aircraft','Aircraft','Plane'],['site','Impact site','MapPin'],['analysis','Analysis','ChartNoAxesCombined']]
