/** @format */

class ChoiceScene extends Phaser.Scene {
	constructor() {
		super("ChoiceScene");
	}

	init(data) {
		this.changed = data.changed || false;
		this.isFrantic = data.isFrantic || false;
	}

	create() {
		const width = this.scale.width;
		const height = this.scale.height;

		this.cameras.main.setBackgroundColor("#000000");

		// Different text if player was being frantic
		let mainText = "Time ran out.\nGo back and change things?";
		if (this.isFrantic) {
			mainText =
				"You tried so hard...\nbut was that what mattered?\n\nGo back again?";
		}

		this.add
			.text(width / 2, height / 2 - 60, mainText, {
				fontFamily: "Arial",
				fontSize: 22,
				color: "#ffffff",
				align: "center",
			})
			.setOrigin(0.5);

		// Add hint about the true ending
		if (!this.changed) {
			this.add
				.text(width / 2, height / 2 + 20, "(Sometimes the best moments\nare the quiet ones)", {
					fontFamily: "Arial",
					fontSize: 14,
					color: "#888888",
					align: "center",
				})
				.setOrigin(0.5);
		}

		this.add
			.text(width / 2, height / 2 + 80, "Y: Yes  |  N: No", {
				fontFamily: "Arial",
				fontSize: 18,
				color: "#dddddd",
			})
			.setOrigin(0.5);

		this.yKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Y);
		this.nKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.N);
	}

	update() {
		if (Phaser.Input.Keyboard.JustDown(this.yKey)) {
			this.scene.start("DreamScene", { changed: true });
		}
		if (Phaser.Input.Keyboard.JustDown(this.nKey)) {
			this.scene.start("TrueEndingScene");
		}
	}
}
