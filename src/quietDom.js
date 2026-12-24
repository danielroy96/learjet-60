// Writing an unchanged value still makes the browser restyle the page. During
// playback that cost more than the drawing, so write only what has changed.
export const px=v=>Math.round(v*10)/10+'px'
export function say(el,text){
 text=String(text)
 const node=el.firstChild
 // Changing the characters of a text node leaves the element tree alone.
 if(node&&node===el.lastChild&&node.nodeType===3){if(node.data!==text)node.data=text}
 else if(el.textContent!==text)el.textContent=text
}
export function reveal(el,shown){if(el.hidden===!!shown)el.hidden=!shown}
export function put(el,name,value){if(el.style[name]!==value)el.style[name]=value}
