/** @format */

class TrueEndingScene extends Phaser.Scene {
	constructor() {
		super("TrueEndingScene");
		this.restarting = false;
	}

	preload() {
		if (!this.cache.video.exists("endingVideo")) {
			this.load.video("endingVideo", "assets/Scene_a_cozy.mp4");
		}
	}

	create() {
		this.restarting = false;
		const width = this.scale.width;
		const height = this.scale.height;

		this.cameras.main.setBackgroundColor("#000000");

		// Stop dream music cleanly if still active
		this.sound.stopByKey("dreamMusic");

		// 1. THE VIDEO
		const vid = this.add.video(width / 2, height / 2, "endingVideo");
		vid.setVolume(1);

		const fitVideo = () => {
			if (vid.width > 0 && vid.height > 0) {
				const scaleX = width / vid.width;
				const scaleY = height / vid.height;
				vid.setScale(Math.max(scaleX, scaleY));
			}
		};

		vid.on("play", fitVideo);
		vid.on("metadata", fitVideo);
		vid.play(false);

		// 2. THE TEXT LAYERS
		const mainText = this.add
			.text(width / 2, height / 2 - 10, "I wouldn't change a thing.", {
				fontFamily: '"Fraunces", Georgia, serif',
				fontSize: "30px",
				color: "#fff9ef",
				align: "center",
				fontStyle: "italic",
			})
			.setOrigin(0.5)
			.setAlpha(0)
			.setDepth(10);

		const thankText = this.add
			.text(width / 2, height / 2 + 44, "(Thank you, Ru.)", {
				fontFamily: '"Plus Jakarta Sans", Arial, sans-serif',
				fontSize: "15px",
				color: "#a89d94",
				align: "center",
			})
			.setOrigin(0.5)
			.setAlpha(0)
			.setDepth(10);

		const restartText = this.add
			.text(width / 2, height - 38, "Press ENTER or click to wake up", {
				fontFamily: '"Plus Jakarta Sans", Arial, sans-serif',
				fontSize: "12px",
				color: "#7a7068",
			})
			.setOrigin(0.5)
			.setAlpha(0)
			.setDepth(10)
			.setInteractive({ useHandCursor: true });

		restartText.on("pointerover", () => restartText.setColor("#dfd3c8"));
		restartText.on("pointerout", () => restartText.setColor("#7a7068"));
		restartText.on("pointerdown", () => this.wakeUp());

		// 3. TIMING
		this.tweens.add({
			targets: mainText,
			alpha: 1,
			duration: 2000,
			delay: 7000,
			ease: "Power2",
		});

		this.tweens.add({
			targets: thankText,
			alpha: 1,
			duration: 2000,
			delay: 9800,
			ease: "Power2",
		});

		this.tweens.add({
			targets: restartText,
			alpha: 1,
			duration: 1200,
			delay: 13000,
			ease: "Linear",
		});

		this.enterKey = this.input.keyboard.addKey(
			Phaser.Input.Keyboard.KeyCodes.ENTER
		);
	}

	wakeUp() {
		if (this.restarting) return;
		this.restarting = true;
		this.cameras.main.fadeOut(1000, 0, 0, 0);
		this.time.delayedCall(1000, () => {
			this.scene.start("TitleScene");
		});
	}

	update() {
		if (Phaser.Input.Keyboard.JustDown(this.enterKey)) {
			this.wakeUp();
		}
	}
}
