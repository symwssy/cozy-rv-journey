// The names of the first four drinks are stable inventory keys in existing saves.
const sweet=['少糖','去糖','多糖'],cold=['少冰','去冰','多冰',...sweet]
const coffee=['浓一点',...sweet],latte=[...coffee,'燕麦奶']
const fruit=['slice','press','strain','ice'],espresso=['load','grind','tamp','extract']
const tea=['flowers','water','heat','infuse']
function entry(title,chapter,kind,base,tone,accent,note,mods,steps,equipment={}){
 return {title,chapter,kind,base,tone,accent,note,mods,steps:[...steps,'serve'],equipment}
}
export const book={
 手冲咖啡:entry('经典手冲咖啡',-1,'coffee',22,'#763415','#854b35','现磨中细粉，闷蒸后绕圈注水',coffee,['load','grind','water','heat','filter','bloom','brew']),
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
export const hot=name=>['coffee','tea','latte'].includes(book[name]?.kind)
export const availableMods=name=>book[name]?.mods||[]
export const drinkNames=Object.keys(book)
export const townRecipes=chapter=>drinkNames.filter(k=>book[k].chapter===chapter)
export const learned=(d,k)=>k==='手冲咖啡'||!!d.recipes?.includes(k)
export function learnRecipes(d,chapter=d.chapter){
 if(!Array.isArray(d.recipes))d.recipes=[]
 const added=townRecipes(chapter).filter(k=>!learned(d,k))
 d.recipes.push(...added)
 return added
}
export const mastered=(d,chapter=d.chapter)=>townRecipes(chapter).length>0&&townRecipes(chapter).every(k=>learned(d,k))
export function needsEquipment(d,k){
 const {coffee,ice}=book[k].equipment
 const needs=[]
 if(coffee>(d.upgrades?.coffee||1))needs.push('咖啡机 Lv.'+coffee)
 if(ice&&!d.upgrades?.ice)needs.push('制冰气泡台')
 return needs.join('、')
}
export const availableDrinks=d=>drinkNames.filter(k=>learned(d,k)&&!needsEquipment(d,k))
export function salePrice(d,name,grade='A'){
 const recipe=book[name]
 if(!recipe)return 0
 const u=d.upgrades||{}
 const multiplier=recipe.kind==='coffee'||recipe.kind==='latte'?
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
