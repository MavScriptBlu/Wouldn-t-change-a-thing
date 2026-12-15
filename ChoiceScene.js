/** @format */

class ChoiceScene extends Phaser.Scene {
	constructor() {
		super("ChoiceScene");
		this.chosen = false;
	}

	init(data) {
		this.changed = (data && data.changed) || false;
		this.isFrantic = (data && data.isFrantic) || false;
	}

	create() {
		this.chosen = false;
		const width = this.scale.width;
		const height = this.scale.height;

		this.cameras.main.setBackgroundColor("#09070c");

		const voiceLine = this.isFrantic
			? "You chased every moment...\nbut was that what mattered?"
			: "The dream grew quiet.";

		this.add
			.text(width / 2, 86, voiceLine, {
				fontFamily: '"Plus Jakarta Sans", Arial, sans-serif',
				fontSize: "14px",
				color: "#b9afa6",
				align: "center",
				lineSpacing: 5,
			})
			.setOrigin(0.5);

		this.add
			.text(
				width / 2,
				148,
				'"If you could go back...\nwould you change anything?"',
				{
					fontFamily: '"Fraunces", Georgia, serif',
					fontStyle: "italic",
					fontSize: "24px",
					color: "#fff7ec",
					align: "center",
					lineSpacing: 6,
				}
			)
			.setOrigin(0.5);

		if (!this.changed) {
			this.add
				.text(
					width / 2,
					206,
					"(Think of who was right beside you.)",
					{
						fontFamily: '"Plus Jakarta Sans", Arial, sans-serif',
						fontSize: "12px",
						color: "#8f847c",
						align: "center",
					}
				)
				.setOrigin(0.5);
		}

		// Clickable buttons + Y/N keyboard shortcuts
		this.makeChoiceButton(
			width / 2 - 115,
			268,
			190,
			38,
			"Y · Go back & change",
			() => this.pickChoice(true)
		);
		this.makeChoiceButton(
			width / 2 + 115,
			268,
			210,
			38,
			"N · Wouldn't change a thing",
			() => this.pickChoice(false),
			true
		);

		this.yKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Y);
		this.nKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.N);
	}

	makeChoiceButton(x, y, w, h, label, onClick, isWarm = false) {
		const bg = this.add.graphics();
		const draw = (hovered) => {
			bg.clear();
			bg.fillStyle(
				hovered ? (isWarm ? 0x3b2730 : 0x26212c) : 0x15111a,
				0.95
			);
			bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 8);
			bg.lineStyle(
				1.2,
				hovered ? (isWarm ? 0xffe0a8 : 0xd0c6bc) : 0x6f635c,
				0.85
			);
			bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 8);
		};
		draw(false);

		const text = this.add
			.text(x, y, label, {
				fontFamily: '"Plus Jakarta Sans", Arial, sans-serif',
				fontSize: "12px",
				fontStyle: "500",
				color: isWarm ? "#ffe9c4" : "#ddd4cb",
			})
			.setOrigin(0.5);

		const zone = this.add
			.zone(x, y, w, h)
			.setInteractive({ useHandCursor: true });

		zone.on("pointerover", () => {
			draw(true);
			text.setScale(1.02);
		});
		zone.on("pointerout", () => {
			draw(false);
			text.setScale(1);
		});
		zone.on("pointerdown", onClick);
	}

	pickChoice(goBack) {
		if (this.chosen) return;
		this.chosen = true;
		this.cameras.main.fadeOut(700, 0, 0, 0);
		this.time.delayedCall(700, () => {
			if (goBack) {
				this.scene.start("DreamScene", { changed: true });
			} else {
				this.scene.start("TrueEndingScene");
			}
		});
	}

	update() {
		if (Phaser.Input.Keyboard.JustDown(this.yKey)) {
			this.pickChoice(true);
		}
		if (Phaser.Input.Keyboard.JustDown(this.nKey)) {
			this.pickChoice(false);
		}
	}
}
