'use strict';

var F = require("your-custom-battleship/hub");

// The coolant of the Schematic Builder and of the engines. Cryofluid is not on every planet: Erekir uses hydrogen, any
// other planet a liquid of its own, and a planet with no liquid to get uses an item. The choice depends only on the
// planet (and, with no data about it, on the map), so the server, the clients and a reloaded save get the same one.
var cool = {liquid: Liquids.cryofluid, item: null};

var TREE_LIMIT = 5000;

function hashOf(text){
    var h = 0;
    for(var i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
    return Math.abs(h);
}

function planetLiquids(planet){
    var found = {};
    function take(l){
        if(l != null && l instanceof Packages.mindustry.type.Liquid && !l.hidden) found["" + l.name] = l;
    }
    // Liquids researched on the planet, and the liquids its blocks make.
    function takeOutputs(blk){
        try{
            if(blk.outputLiquid != null) take(blk.outputLiquid.liquid);
        }catch(e){  }
        try{
            var many = blk.outputLiquids;
            if(many != null) for(var i = 0; i < many.length; i++) take(many[i].liquid);
        }catch(e){  }
        try{
            if(blk.result != null) take(blk.result);
        }catch(e){  }
    }
    try{
        if(planet.techTree != null){
            var queue = [planet.techTree], head = 0;
            while(head < queue.length && head < TREE_LIMIT){
                var node = queue[head++], c = node.content;
                if(c instanceof Packages.mindustry.type.Liquid) take(c);
                else if(c instanceof Packages.mindustry.world.Block) takeOutputs(c);
                for(var k = 0; k < node.children.size; k++) queue.push(node.children.get(k));
            }
        }
        var all = Vars.content.liquids();
        for(var i = 0; i < all.size; i++){
            if(all.get(i).shownPlanets.contains(planet)) take(all.get(i));
        }
    }catch(e){
        F.logErr("planet liquids", e);
    }
    // A planet with no data: what pumps can reach on this map.
    if(Object.keys(found).length == 0 && Vars.world != null){
        try{
            Vars.world.tiles.eachTile(cons(t => {
                var f = t.floor();
                if(f != null && f.liquidDrop != null) take(f.liquidDrop);
            }));
        }catch(e){
            F.logErr("map liquids", e);
        }
    }
    return Object.keys(found).sort().map(name => found[name]);
}

// items: the building items of the planet; fuels: the items the fuel booster burns.
function pickCoolant(planet, items, fuels){
    cool.liquid = null;
    cool.item = null;
    if(planet == Planets.serpulo){
        cool.liquid = Liquids.cryofluid;
        return;
    }
    if(planet == Planets.erekir){
        cool.liquid = Liquids.hydrogen;
        return;
    }
    var seed = hashOf("" + planet.name);
    var liquids = planetLiquids(planet);
    // Water already boosts the engines, so it is the coolant only if the planet has nothing else.
    var other = liquids.filter(l => l.id != Liquids.water.id);
    if(other.length > 0) liquids = other;
    if(liquids.length > 0){
        cool.liquid = liquids[seed % liquids.length];
        return;
    }
    var free = items.filter(it => !fuels.some(f => f.item.id == it.id));
    if(free.length == 0) free = items;
    if(free.length > 0) cool.item = free[seed % free.length];
    else cool.liquid = Liquids.cryofluid;
}

function coolantName(){
    var c = cool.liquid != null ? cool.liquid : cool.item;
    return c == null ? "" : "" + c.name;
}

F.cool = cool;
F.pickCoolant = pickCoolant;
F.planetLiquids = planetLiquids;
F.coolantName = coolantName;
