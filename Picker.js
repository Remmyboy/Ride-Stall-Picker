/**
 * Ride & Stall Picker — an eyedropper tool for OpenRCT2
 *
 * Pick any ride or stall on the map and stamp down copies.
 * Features ghost preview, rotation, multi-place, and a HUD overlay.
 *
 * https://github.com/YOURNAME/openrct2-ride-picker
 * Licence: MIT
 */

var pendingRide = null;
var currentDirection = 2;
var ghostPos = null;
var placerRideId = null;
var DIR_NAMES = ["North", "East", "South", "West"];
var HUD_CLASS = "ride-picker-hud";

// ── UI ──────────────────────────────────────────────

function showHud(state, rideName, direction) {
  var existing = ui.getWindow(HUD_CLASS);
  if (existing) { existing.close(); }

  var stateText = "";
  var dirText = "";

  if (state === "picking") {
    stateText = "{YELLOW}Click a ride or stall to pick it";
  } else if (state === "placing") {
    stateText = "{GREEN}Picked: {WHITE}" + rideName;
    dirText = "{YELLOW}Direction: {WHITE}" + DIR_NAMES[direction];
  }

  var widgets = [
    {
      type: "label",
      name: "stateLabel",
      x: 10,
      y: 18,
      width: 280,
      height: 14,
      text: stateText
    }
  ];

  if (state === "placing") {
    widgets.push({
      type: "label",
      name: "dirLabel",
      x: 10,
      y: 36,
      width: 180,
      height: 14,
      text: dirText
    });
    widgets.push({
      type: "button",
      name: "rotateBtn",
      x: 195,
      y: 33,
      width: 95,
      height: 18,
      text: "Rotate >>",
      onClick: function() {
        currentDirection = (currentDirection + 1) % 4;
        updateHudDirection();
      }
    });
  }

  ui.openWindow({
    classification: HUD_CLASS,
    title: "Ride Picker",
    width: 300,
    height: state === "placing" ? 58 : 38,
    x: ui.width - 310,
    y: 50,
    widgets: widgets
  });
}

function updateHudDirection() {
  var w = ui.getWindow(HUD_CLASS);
  if (!w) return;
  try {
    var dirWidget = w.findWidget("dirLabel");
    if (dirWidget) {
      dirWidget.text = "{YELLOW}Direction: {WHITE}" + DIR_NAMES[currentDirection];
    }
  } catch (e) {}
}

function closeHud() {
  var existing = ui.getWindow(HUD_CLASS);
  if (existing) { existing.close(); }
}

// ── Tile helpers ────────────────────────────────────

function findRideOnTile(x, y) {
  var tileX = Math.floor(x / 32);
  var tileY = Math.floor(y / 32);
  var tile = map.getTile(tileX, tileY);
  for (var i = 0; i < tile.numElements; i++) {
    var el = tile.elements[i];
    if (el.type === "track") {
      return { rideId: el.ride, trackType: el.trackType };
    }
  }
  return null;
}

function getRideInfo(rideId) {
  var rides = map.rides;
  for (var i = 0; i < rides.length; i++) {
    if (rides[i].id === rideId) return rides[i];
  }
  return null;
}

function getObjectIndex(ride) {
  for (var k in ride.object) {
    if (k === "index") return ride.object[k];
  }
  return 0;
}

function getSurfaceZ(mapX, mapY) {
  var tileX = Math.floor(mapX / 32);
  var tileY = Math.floor(mapY / 32);
  var tile = map.getTile(tileX, tileY);
  for (var i = 0; i < tile.numElements; i++) {
    if (tile.elements[i].type === "surface") {
      return tile.elements[i].baseHeight * 8;
    }
  }
  return 0;
}

// ── Ghost management ────────────────────────────────

function removeGhost() {
  if (!ghostPos) return;
  context.executeAction("trackremove", {
    x: ghostPos.x,
    y: ghostPos.y,
    z: ghostPos.z,
    direction: ghostPos.direction,
    trackType: ghostPos.trackType,
    ride: ghostPos.rideId,
    sequence: 0,
    flags: 104
  }, function () {});
  ghostPos = null;
}

function placeGhost(mapX, mapY, rideId) {
  var z = getSurfaceZ(mapX, mapY);
  context.executeAction("trackplace", {
    x: mapX,
    y: mapY,
    z: z,
    direction: currentDirection,
    ride: rideId,
    trackType: pendingRide.trackType,
    rideType: pendingRide.type,
    brakeSpeed: 0,
    colour: 0,
    seatRotation: 0,
    trackPlaceFlags: 0,
    isFromTrackDesign: false,
    flags: 104
  }, function (r) {
    if (!r.error) {
      ghostPos = {
        x: mapX,
        y: mapY,
        z: z,
        direction: currentDirection,
        trackType: pendingRide.trackType,
        rideId: rideId
      };
    }
  });
}

// ── Core flow ───────────────────────────────────────

function createRideAndStartPlacer() {
  var createArgs = {
    rideType: pendingRide.type,
    rideObject: pendingRide.objectIndex,
    entranceObject: 0,
    colour1: 0,
    colour2: 0,
    inspectionInterval: 2,
    flags: -2147483648
  };

  context.executeAction("ridecreate", createArgs, function (result) {
    if (result.error) {
      park.postMessage("[Picker] ridecreate failed: " + result.errorMessage);
      return;
    }

    var newRideId = 0;
    for (var k in result) {
      if (k === "ride") { newRideId = result[k]; break; }
    }
    placerRideId = newRideId;

    showHud("placing", pendingRide.name, currentDirection);

    ui.activateTool({
      id: "ride-placer",
      cursor: "cross_hair",
      onMove: function (e) {
        if (!e.mapCoords || e.mapCoords.x <= 0) return;
        removeGhost();
        placeGhost(e.mapCoords.x, e.mapCoords.y, placerRideId);
      },
      onDown: function (e) {
        if (!e.mapCoords || e.mapCoords.x <= 0) return;

        removeGhost();

        var z = getSurfaceZ(e.mapCoords.x, e.mapCoords.y);
        context.executeAction("trackplace", {
          x: e.mapCoords.x,
          y: e.mapCoords.y,
          z: z,
          direction: currentDirection,
          ride: placerRideId,
          trackType: pendingRide.trackType,
          rideType: pendingRide.type,
          brakeSpeed: 0,
          colour: 0,
          seatRotation: 0,
          trackPlaceFlags: 0,
          isFromTrackDesign: false,
          flags: 1
        }, function (r2) {
          if (r2.error) {
            park.postMessage("[Picker] Place failed: " + r2.errorMessage);
          } else {
            // Pre-create the next ride for multi-place
            context.executeAction("ridecreate", createArgs, function (r3) {
              if (!r3.error) {
                var nextId = 0;
                for (var k2 in r3) {
                  if (k2 === "ride") { nextId = r3[k2]; break; }
                }
                placerRideId = nextId;
              }
            });
          }
        });
      },
      onFinish: function () {
        removeGhost();
        closeHud();
      }
    });
  });
}

function activatePicker() {
  currentDirection = 2;
  showHud("picking");

  ui.activateTool({
    id: "ride-picker",
    cursor: "cross_hair",
    onDown: function (e) {
      if (!e.mapCoords || e.mapCoords.x <= 0) return;

      var found = findRideOnTile(e.mapCoords.x, e.mapCoords.y);
      if (!found) {
        park.postMessage("[Picker] No ride/stall on this tile.");
        return;
      }

      var ride = getRideInfo(found.rideId);
      if (!ride) {
        park.postMessage("[Picker] Could not find ride #" + found.rideId);
        return;
      }

      pendingRide = {
        type: ride.type,
        objectIndex: getObjectIndex(ride),
        trackType: found.trackType,
        name: ride.name
      };

      createRideAndStartPlacer();
    },
    onFinish: function () {
      // HUD stays open — placer's onFinish handles cleanup
    }
  });
}

// ── Plugin registration ─────────────────────────────

var main = function () {
  ui.registerMenuItem("Ride/Stall Picker", function () {
    activatePicker();
  });

  ui.registerShortcut({
    id: "ride-picker.activate",
    text: "Activate Ride/Stall Picker",
    bindings: ["F9"],
    callback: function () {
      activatePicker();
    }
  });

  ui.registerShortcut({
    id: "ride-picker.rotate",
    text: "Rotate Picked Ride/Stall",
    bindings: [],
    callback: function () {
      currentDirection = (currentDirection + 1) % 4;
      updateHudDirection();
    }
  });
};

registerPlugin({
  name: "Ride & Stall Picker",
  version: "1.0.0",
  authors: ["RemmyBoy"],
  type: "local",
  licence: "MIT",
  targetApiVersion: 34,
  main: main
});
