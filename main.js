/** @format */

// Game config
// CARD 2: Classic Indie Resolution - 640x360 (16:9 ratio, more manageable size)
const config = {
	type: Phaser.AUTO,
	width: 640,  // Smaller, fits better on screen
	height: 360, // Keeps 16:9 ratio for video
	backgroundColor: "#000000",
	parent: "gameContainer", // Optional: helps with HTML styling

	scale: {
		mode: Phaser.Scale.FIT, // Scales to fit window
		autoCenter: Phaser.Scale.CENTER_BOTH, // Centers in browser
	},

	physics: {
		default: "arcade",
		arcade: {
			gravity: { y: 0 },
			debug: false,
		},
	},
	scene: [TitleScene, DreamScene, ChoiceScene, TrueEndingScene],
};

new Phaser.Game(config);
