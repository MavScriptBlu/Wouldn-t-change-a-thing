/** @format */

class TitleScene extends Phaser.Scene {
	constructor() {
		super("TitleScene");
		this.isStarting = false;
	}

	preload() {
		if (!this.textures.exists("titleBackdrop")) {
			this.load.image(
				"titleBackdrop",
				"src/assets/images/title_dream_meadow_1796456072837.jpg"
			);
		}

		if (!this.textures.exists("dog")) {
			this.load.atlas("dog", "assets/RuAtlas.png", "assets/RuAtlas.json");
		}

		if (!this.textures.exists("player")) {
			this.load.spritesheet("player", "assets/MavScriptSpritesheet.PNG", {
				frameWidth: 170,
				frameHeight: 220,
			});
		}

		if (!this.cache.audio.exists("dreamMusic")) {
			this.load.audio(
				"dreamMusic",
				"assets/lofi-girl-lofi-hiphop-beats-328177.mp3"
			);
		}
	}

	create() {
		this.isStarting = false;
		const width = this.scale.width;
		const height = this.scale.height;

		// Background meadow artwork scaled to cover 640x360 cleanly
		const bg = this.add.image(width / 2, height / 2, "titleBackdrop");
		const coverScale = Math.max(width / bg.width, height / bg.height) * 1.04;
		bg.setScale(coverScale);
		bg.setDepth(0);

		// Gentle breathing drift on the backdrop
		this.tweens.add({
			targets: bg,
			scale: coverScale * 1.03,
			x: width / 2 - 6,
			duration: 9000,
			yoyo: true,
			repeat: -1,
			ease: "Sine.easeInOut",
		});

		// Measured dusk gradient scrim for crisp WCAG AA legibility
		const scrimCanvas = this.textures.exists("titleScrim")
			? null
			: this.textures.createCanvas("titleScrim", width, height);
		if (scrimCanvas) {
			const ctx = scrimCanvas.context;
			const grad = ctx.createLinearGradient(0, 0, 0, height);
			grad.addColorStop(0, "rgba(14, 11, 22, 0.55)");
			grad.addColorStop(0.42, "rgba(18, 13, 24, 0.45)");
			grad.addColorStop(0.75, "rgba(16, 12, 20, 0.62)");
			grad.addColorStop(1, "rgba(10, 8, 14, 0.82)");
			ctx.fillStyle = grad;
			ctx.fillRect(0, 0, width, height);
			scrimCanvas.refresh();
		}
		this.add.image(width / 2, height / 2, "titleScrim").setDepth(1);

		// Soft firefly particle texture
		if (!this.textures.exists("titleMote")) {
			const g = this.add.graphics();
			g.fillStyle(0xffe9a6, 1);
			g.fillCircle(3, 3, 3);
			g.generateTexture("titleMote", 6, 6);
			g.destroy();
		}

		this.add
			.particles(0, 0, "titleMote", {
				x: { min: 20, max: width - 20 },
				y: { min: height * 0.45, max: height - 10 },
				lifespan: { min: 4500, max: 7500 },
				speedY: { min: -16, max: -6 },
				speedX: { min: -10, max: 10 },
				scale: { start: 0.25, end: 0.65 },
				alpha: { start: 0, end: 0.75 },
				tint: [0xfff2c6, 0xffd28a, 0xffb79a],
				blendMode: "ADD",
				frequency: 260,
				maxParticles: 28,
			})
			.setDepth(2);

		// Peaceful resting Ru silhouette in the foreground grass
		if (!this.anims.exists("title_ru_sit")) {
			this.anims.create({
				key: "title_ru_sit",
				frames: [
					{ key: "dog", frame: "sit_1.png" },
					{ key: "dog", frame: "sit_2.png" },
				],
				frameRate: 1.5,
				repeat: -1,
			});
		}

		const ruShadow = this.add
			.ellipse(width * 0.82, height * 0.79, 32, 10, 0x09080c, 0.45)
			.setDepth(3);
		const ruSprite = this.add
			.sprite(width * 0.82, height * 0.73, "dog", "sit_1.png")
			.setScale(0.085)
			.setDepth(4);
		ruSprite.play("title_ru_sit");

		// Subtle breathing tween on Ru & shadow
		this.tweens.add({
			targets: ruSprite,
			scaleY: 0.088,
			duration: 2000,
			yoyo: true,
			repeat: -1,
			ease: "Sine.easeInOut",
		});
		this.tweens.add({
			targets: ruShadow,
			alpha: 0.35,
			duration: 2000,
			yoyo: true,
			repeat: -1,
			ease: "Sine.easeInOut",
		});

		// Kicker text
		this.add
			.text(width / 2, 92, "A dream remembered", {
				fontFamily: '"Fraunces", Georgia, serif',
				fontStyle: "italic",
				fontSize: "13px",
				color: "#f4d3a1",
				letterSpacing: 1.5,
			})
			.setOrigin(0.5)
			.setDepth(5)
			.setShadow(0, 1, "rgba(0,0,0,0.75)", 4);

		// Main Title Display
		const titleText = this.add
			.text(width / 2, 134, "I Wouldn't Change a Thing", {
				fontFamily: '"Fraunces", Georgia, serif',
				fontSize: "34px",
				fontStyle: "600",
				color: "#fffaf2",
				align: "center",
			})
			.setOrigin(0.5)
			.setDepth(5)
			.setShadow(0, 3, "rgba(10, 6, 14, 0.85)", 8);

		// Subtle hairline divider
		const divider = this.add
			.rectangle(width / 2, 170, 150, 1, 0xf2cfa0, 0.55)
			.setDepth(5);

		// Subtitle
		this.add
			.text(
				width / 2,
				192,
				"Walk the golden-hour meadow with Ru. Gather small memories,\nor simply sit beside her before the sun sets.",
				{
					fontFamily: '"Plus Jakarta Sans", Arial, sans-serif',
					fontSize: "12px",
					color: "#e6dcd0",
					align: "center",
					lineSpacing: 5,
				}
			)
			.setOrigin(0.5)
			.setDepth(5)
			.setShadow(0, 1, "rgba(0,0,0,0.8)", 4);

		// Start Button (interactive container with hover & click)
		const btnX = width / 2;
		const btnY = 256;
		const btnWidth = 156;
		const btnHeight = 40;

		const btnBg = this.add
			.graphics()
			.setDepth(5);

		const drawButton = (hovered) => {
			btnBg.clear();
			btnBg.fillStyle(hovered ? 0x3b2730 : 0x1d151f, hovered ? 0.94 : 0.84);
			btnBg.fillRoundedRect(
				btnX - btnWidth / 2,
				btnY - btnHeight / 2,
				btnWidth,
				btnHeight,
				8
			);
			btnBg.lineStyle(1.5, hovered ? 0xffe0a8 : 0xe4be8a, hovered ? 1 : 0.78);
			btnBg.strokeRoundedRect(
				btnX - btnWidth / 2,
				btnY - btnHeight / 2,
				btnWidth,
				btnHeight,
				8
			);
		};
		drawButton(false);

		const btnLabel = this.add
			.text(btnX, btnY, "Start", {
				fontFamily: '"Plus Jakarta Sans", Arial, sans-serif',
				fontSize: "15px",
				fontStyle: "600",
				color: "#fff7ea",
				letterSpacing: 0.8,
			})
			.setOrigin(0.5)
			.setDepth(6);

		const hitZone = this.add
			.zone(btnX, btnY, btnWidth, btnHeight)
			.setDepth(7)
			.setInteractive({ useHandCursor: true });

		hitZone.on("pointerover", () => {
			if (this.isStarting) return;
			drawButton(true);
			btnLabel.setScale(1.03);
		});

		hitZone.on("pointerout", () => {
			if (this.isStarting) return;
			drawButton(false);
			btnLabel.setScale(1.0);
		});

		hitZone.on("pointerdown", () => {
			this.beginDream();
		});

		// Controls summary at bottom
		this.add
			.text(
				width / 2,
				height - 26,
				"Arrows / WASD: Walk   ·   E: Throw Ball   ·   SPACE: Sit with Ru",
				{
					fontFamily: '"Plus Jakarta Sans", Arial, sans-serif',
					fontSize: "11px",
					color: "#cabfb4",
				}
			)
			.setOrigin(0.5)
			.setDepth(5)
			.setAlpha(0.88);

		// Fade-in curtain
		this.fadeCurtain = this.add
			.rectangle(width / 2, height / 2, width, height, 0x09070c, 1)
			.setDepth(50);
		this.tweens.add({
			targets: this.fadeCurtain,
			alpha: 0,
			duration: 900,
			ease: "Power2",
		});

		// Gentle entrance motion for title elements
		titleText.setAlpha(0);
		divider.setScale(0.4, 1);
		this.tweens.add({
			targets: titleText,
			alpha: 1,
			duration: 800,
			delay: 150,
			ease: "Power2",
		});
		this.tweens.add({
			targets: divider,
			scaleX: 1,
			duration: 700,
			delay: 250,
			ease: "Power2",
		});

		// Allow Enter or Space to start
		this.enterKey = this.input.keyboard.addKey(
			Phaser.Input.Keyboard.KeyCodes.ENTER
		);
		this.spaceKey = this.input.keyboard.addKey(
			Phaser.Input.Keyboard.KeyCodes.SPACE
		);
	}

	update() {
		if (
			!this.isStarting &&
			(Phaser.Input.Keyboard.JustDown(this.enterKey) ||
				Phaser.Input.Keyboard.JustDown(this.spaceKey))
		) {
			this.beginDream();
		}
	}

	playStartChime() {
		try {
			const ctx = this.sound.context;
			if (!ctx) return;
			if (ctx.state === "suspended") ctx.resume();
			const now = ctx.currentTime;
			[392.0, 493.88, 587.33].forEach((freq, idx) => {
				const osc = ctx.createOscillator();
				const gain = ctx.createGain();
				osc.type = "sine";
				osc.frequency.setValueAtTime(freq, now + idx * 0.07);
				gain.gain.setValueAtTime(0.001, now + idx * 0.07);
				gain.gain.exponentialRampToValueAtTime(0.06, now + idx * 0.07 + 0.04);
				gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.07 + 0.7);
				osc.connect(gain);
				gain.connect(ctx.destination);
				osc.start(now + idx * 0.07);
				osc.stop(now + idx * 0.07 + 0.72);
			});
		} catch (_e) {
			// Ignore audio context issues in restricted environments
		}
	}

	beginDream() {
		if (this.isStarting) return;
		this.isStarting = true;
		this.playStartChime();

		this.tweens.add({
			targets: this.fadeCurtain,
			alpha: 1,
			duration: 700,
			ease: "Power2",
			onComplete: () => {
				this.scene.start("DreamScene", { changed: false });
			},
		});
	}
}
