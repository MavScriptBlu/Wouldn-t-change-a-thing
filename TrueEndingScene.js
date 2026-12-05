/** @format */

class TrueEndingScene extends Phaser.Scene {
	constructor() {
		super("TrueEndingScene");
	}

	preload() {
		// Make sure the file name matches exactly what you have in your folder
		this.load.video("endingVideo", "assets/Scene_a_cozy.mp4");
	}

	create() {
		const width = this.scale.width;
		const height = this.scale.height;

		// 1. THE VIDEO
		// We place it at center screen
		const vid = this.add.video(width / 2, height / 2, "endingVideo");

		// CRITICAL CHANGE: setLoop(false)
		// We want it to play once and stop on the black screen at the end.
		vid.play(false);

		// CARD 2: Scale Factor Math - Wait for video to load, then calculate proper scale
		vid.on('play', () => {
			const scaleX = width / vid.width;
			const scaleY = height / vid.height;
			const finalScale = Math.max(scaleX, scaleY);
			vid.setScale(finalScale);
		});

		// Optional: Ensure volume is up (though browsers sometimes block audio until interaction)
		vid.setVolume(1);

		// 2. THE TEXT LAYERS
		// These are hidden (alpha: 0) initially

		// Main emotional text
		const mainText = this.add
			.text(width / 2, height / 2, "I wouldn't change a thing.", {
				fontFamily: "Arial",
				fontSize: 32,
				color: "#ffffff",
				align: "center",
				fontStyle: "italic",
			})
			.setOrigin(0.5)
			.setAlpha(0);

		// Subtext / Thank you
		const thankText = this.add
			.text(width / 2, height / 2 + 60, "(Thank you, Ru.)", {
				fontFamily: "Arial",
				fontSize: 18,
				color: "#888888",
				align: "center",
			})
			.setOrigin(0.5)
			.setAlpha(0);

		// Restart prompt (Optional, appears very late)
		const restartText = this.add
			.text(width / 2, height - 40, "Press ENTER to wake up", {
				fontFamily: "Arial",
				fontSize: 14,
				color: "#444444",
			})
			.setOrigin(0.5)
			.setAlpha(0);

		// 3. THE TIMING
		// Based on your video, the screen goes dark around 6-7 seconds.
		// We wait for that darkness before showing the text.

		// Fade in main text at 7 seconds (7000ms)
		this.tweens.add({
			targets: mainText,
			alpha: 1,
			duration: 2000,
			delay: 7000,
			ease: "Power2",
		});

		// Fade in thank you text at 10 seconds (10000ms)
		this.tweens.add({
			targets: thankText,
			alpha: 1,
			duration: 2000,
			delay: 10000,
			ease: "Power2",
		});

		// Show restart button way later, so they sit in the moment
		this.tweens.add({
			targets: restartText,
			alpha: 1,
			duration: 1000,
			delay: 14000,
			ease: "Linear",
		});

		// 4. RESTART LOGIC - Changed to ENTER key to avoid conflict with sitting mechanic
		this.enterKey = this.input.keyboard.addKey(
			Phaser.Input.Keyboard.KeyCodes.ENTER
		);
	}

	update() {
		// Allow restart only after the video is likely done
		if (Phaser.Input.Keyboard.JustDown(this.enterKey)) {
			this.cameras.main.fadeOut(1000, 0, 0, 0);
			this.time.delayedCall(1000, () => {
				this.scene.start("DreamScene");
			});
		}
	}
}
