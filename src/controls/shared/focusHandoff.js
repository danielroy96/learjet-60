import {onBeforeUnmount,onMounted} from 'vue'

// A modal gives focus back to the button that opened it. When a choice in the
// modal leads somewhere else, such as a study in the report, that place should
// keep the focus. Its focus() call arrives while the modal still holds its
// trap, which answers the focusout event by taking focus back. Remember where
// focus was heading and repeat the call once the modal is gone.
export function useFocusHandoff(isOpen){
 let target=null
 function remember(event){
  const next=event.type==='focusout'?event.relatedTarget:event.target
  if(next&&!isOpen()&&!next.closest('[role=dialog]'))target=next
 }
 const kinds=['focusin','focusout']
 onMounted(()=>kinds.forEach(kind=>document.addEventListener(kind,remember,true)))
 onBeforeUnmount(()=>kinds.forEach(kind=>document.removeEventListener(kind,remember,true)))
 return {
  onOpenAutoFocus(){target=null},
  onCloseAutoFocus(event){
   const next=target
   target=null
   if(!next?.isConnected||next===document.body)return
   event.preventDefault()
   next.focus({preventScroll:true})
  }
 }
}
