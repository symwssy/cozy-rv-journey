// The names of the first four drinks are stable inventory keys in existing saves.
import {currentDrink} from './pasture.js'
const sweet=['少糖','去糖','多糖'],cold=['少冰','去冰','多冰',...sweet]
const coffee=['浓一点',...sweet],latte=[...coffee,'燕麦奶']
const fruit=['slice','press','strain','ice'],espresso=['load','grind','tamp','extract']
const tea=['flowers','water','heat','infuse']
function entry(title,chapter,kind,base,tone,accent,note,mods,steps,equipment={}){
 return {title,chapter,kind,base,tone,accent,note,mods,steps:[...steps,'serve'],equipment}
}
export const book={
 手冲咖啡:entry('经典手冲咖啡',-1,'coffee',22,'#763415','#854b35','现磨中细粉，闷蒸后绕圈注水',coffee,['load','grind','water','heat','filter','bloom','brew']),
 牧场热牛奶:entry('牧场热牛奶',0,'milk',20,'#fff1cc','#b3854d','小火温奶，壶边冒泡就关火',[],['warm']),
 云顶奶盖咖啡:entry('云顶奶盖咖啡',0,'coffee',32,'#865334','#c27c47','现磨手冲，打发奶油后沿杯背铺开',[],['load','grind','water','heat','filter','bloom','brew','whip','cap']),
 花茶:entry('舒缓花茶',0,'tea',25,'#ce633d','#a64c60','揉开干花，等花瓣舒展',sweet,tea),
 牧场鲜奶拿铁:entry('牧场鲜奶拿铁',0,'latte',36,'#be8050','#945530','极细粉与温柔的奶泡',latte,[...espresso,'milk','steam','art'],{coffee:2}),
 果汁:entry('鲜榨橙汁',1,'juice',28,'#f37a16','#b35c17','旋压滤籽，也能用果园鲜果',cold,fruit),
 焦香麦茶:entry('焦香麦茶',1,'tea',30,'#be7626','#9e6326','小火焙香一小勺大麦',sweet,['roast','water','heat','infuse']),
 柠檬汽水:entry('海盐柠檬汽水',2,'soda',35,'#efc848','#517548','鲜柠檬、海盐糖浆、冰块',cold,[...fruit,'syrup','soda']),
 海风气泡美式:entry('海风气泡美式',2,'soda',48,'#875430','#276e6b','浓缩沿冰块缓缓淋下',cold,[...fruit,'syrup','soda',...espresso,'layer'],{ice:true,coffee:3}),
 玫瑰薰衣草茶:entry('玫瑰薰衣草茶',3,'tea',42,'#bd4868','#9e4468','先拣花瓣，再铺上薰衣草',sweet,['flowers','lavender','water','heat','infuse']),
 花田冷泡果茶:entry('花田冷泡果茶',3,'cold',54,'#d57645','#a4484b','压一份果汁，冰浸花茶',cold,[...fruit,'flowers','chill'],{ice:true}),
 林间松子摩卡:entry('林间松子摩卡',4,'latte',65,'#784126','#704033','可可酱、松子碎和一朵奶花',latte,['cocoa',...espresso,'milk','steam','art','nuts'],{coffee:3}),
 肉桂苹果热饮:entry('肉桂苹果热饮',4,'tea',48,'#d9932a','#9a4922','鲜苹果汁与肉桂一起慢煮',sweet,['slice','press','strain','cinnamon','water','heat','infuse'])
}
export const hot=name=>['coffee','tea','latte','milk'].includes(book[name]?.kind)
export const availableMods=name=>book[name]?.mods||[]
export const drinkNames=Object.keys(book)
export const townRecipes=chapter=>drinkNames.filter(k=>book[k].chapter===chapter)
export const learned=(d,k)=>k==='手冲咖啡'||k==='牧场热牛奶'&&d.chapter===0||!!d.recipes?.includes(k)
export function learnRecipe(d,name){
 if(!Object.hasOwn(book,name)||learned(d,name))return false
 if(!Array.isArray(d.recipes))d.recipes=[]
 d.recipes.push(name)
 return true
}
export function learnRecipes(d,chapter=d.chapter){
 const town=chapter===d.chapter?d:d.archives?.[chapter]
 const menu=chapter===0?[town?.met&&'花茶',town?.clerkMet&&'牧场鲜奶拿铁']:townRecipes(chapter)
 return menu.filter(k=>k&&learnRecipe(d,k))
}
export function mastered(d,chapter=d.chapter){
 const town=chapter===d.chapter?d:d.archives?.[chapter]
 // Some older visitors were given both recipes after a single conversation.
 if(chapter===0&&!(town?.met&&town?.clerkMet))return false
 const menu=townRecipes(chapter)
 return menu.length>0&&menu.every(k=>learned(d,k))
}
export function needsEquipment(d,k){
 const {coffee,ice}=book[k].equipment
 const needs=[]
 if(coffee>(d.upgrades?.coffee||1))needs.push('咖啡机 Lv.'+coffee)
 if(ice&&!d.upgrades?.ice)needs.push('制冰气泡台')
 return needs.join('、')
}
export const availableDrinks=d=>drinkNames.filter(k=>currentDrink(d,k)&&learned(d,k)&&!needsEquipment(d,k))
// A menu previews the next ingredient. A finished cup keeps its own ingredient
// even after the last apple has been used or the basket has been refilled.
export const pastureLatte='牧场鲜奶拿铁'
const milkSteps=['load','grind','extract','milk','steam','art']
const machineSteps=[...espresso,'milk','steam','art']
export function recipeFor(d,name,cup){
 const recipe=book[name]
 if(!recipe||d.chapter!==0)return recipe
 if(name==='手冲咖啡')return {...recipe,mods:[],note:'现磨中细粉，闷蒸三秒后按住注水'}
 if(name===pastureLatte)return {...recipe,mods:[],steps:d.upgrades?.coffee>=3?machineSteps:milkSteps}
 if(name==='花茶')return {...recipe,mods:[],steps:['water','heat','flowers','infuse','sieve','serve']}
 if(name==='果汁'){
  const apple=cup===undefined?d.orchardFruits?.includes('红苹果'):cup?.fruit==='红苹果'
  return {...recipe,mods:[],steps:['slice','press','strain','serve'],
   title:apple?'鲜榨苹果汁':'鲜榨果汁',fruit:apple?'红苹果':null,base:apple?27:24,
   tone:apple?'#f2bc36':recipe.tone,accent:apple?'#d64930':recipe.accent,
   note:apple?'用一枚红苹果，压出金黄的果汁':'用车上的常备鲜果，压汁后滤去果籽'}
 }
 return {...recipe,mods:[]}
}
export function salePrice(d,name,grade='A',cup){
 const recipe=recipeFor(d,name,cup)
 if(!recipe)return 0
 const u=d.upgrades||{}
 const multiplier=d.chapter===0?1:recipe.kind==='coffee'||recipe.kind==='latte'?
  (u.coffee>=3?1.6:u.coffee>=2?1.3:1):
  (!hot(name)&&u.ice?1.5:u.tea>=2?1.25:1)
 return Math.round(recipe.base*multiplier*(grade==='S'?1.35:grade==='B'?.75:1))
}

// Keep numeric counts for the map and legacy gifts. The most recently prepared
// cup is the first one served. Unrated stock from an earlier save is grade A.
export const drinkCount=(d,name)=>Math.max(0,Math.floor(Number(d.drinks?.[name])||0))
function lots(d,name){
 d.drinkLots??={}
 const stock=d.drinkLots[name]??=[]
 const n=drinkCount(d,name)
 if(stock.length>n)stock.length=n
 return stock
}
export function peekDrink(d,name){
 if(!drinkCount(d,name))return null
 return lots(d,name).at(-1)||{grade:'A',mods:[],reason:''}
}
export function takeDrink(d,name){
 const cup=peekDrink(d,name)
 if(!cup)return null
 lots(d,name).pop()
 d.drinks[name]=drinkCount(d,name)-1
 return cup
}
export function putDrink(d,name,cup){
 if(!Object.hasOwn(book,name))return
 d.drinks??={}
 lots(d,name).push({grade:'A',mods:[],reason:'',...cup})
 d.drinks[name]=drinkCount(d,name)+1
}
