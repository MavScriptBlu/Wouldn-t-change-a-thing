/** @format */

class DreamScene extends Phaser.Scene {
	constructor() {
		super("DreamScene");
	}

	init(data) {
		this.changed = (data && data.changed) || false;
	}

	preload() {
		if (!this.cache.audio.exists("dreamMusic")) {
			this.load.audio(
				"dreamMusic",
				"assets/lofi-girl-lofi-hiphop-beats-328177.mp3"
			);
		}

		if (!this.textures.exists("player")) {
			this.load.spritesheet("player", "assets/MavScriptSpritesheet.PNG", {
				frameWidth: 170,
				frameHeight: 220,
			});
		}

		if (!this.textures.exists("dog")) {
			this.load.atlas("dog", "assets/RuAtlas.png", "assets/RuAtlas.json");
		}
	}

	create() {
		const width = this.scale.width;
		const height = this.scale.height;
		const worldWidth = 1280;
		const worldHeight = 800;

		this.worldWidth = worldWidth;
		this.worldHeight = worldHeight;
		this.endingTriggered = false;
		this.facingDir = "down";
		this.lastPlayerAnim = "player_down";
		this.memoriesCollected = 0;
		this.totalMemories = 5;
		this.treatsCollected = 0;
		this.throwCount = 0;
		this.totalMovement = 0;
		this.isFrantic = false;
		this.sitTimer = 0;
		this.nearRuTimer = 0;
		this.ball = null;
		this.ballShadow = null;
		this.ballTime = 0;

		// Stop any leftover dream music before starting fresh
		this.sound.stopByKey("dreamMusic");
		this.bgMusic = this.sound.add("dreamMusic", { loop: true, volume: 0.38 });
		this.bgMusic.play();

		// Build textures and animations safely
		this.createCollectibleTextures();
		this.createAnimations();

		// 1. LANDSCAPE TERRAIN & SCENERY
		this.buildLandscape(worldWidth, worldHeight);

		// 2. PLAYER & RU SPRITES
		this.playerShadow = this.add
			.ellipse(340, 326, 26, 10, 0x161b12, 0.35)
			.setDepth(5);
		this.dogShadow = this.add
			.ellipse(382, 328, 22, 8, 0x161b12, 0.35)
			.setDepth(5);

		this.player = this.physics.add.sprite(340, 310, "player", 0);
		this.player.setScale(0.2);
		this.player.setCollideWorldBounds(true);
		this.player.body.setSize(110, 80);
		this.player.body.setOffset(30, 130);

		this.dog = this.physics.add.sprite(
			382,
			316,
			"dog",
			"idle_stand_right.png"
		);
		this.dog.setScale(0.072);
		this.dog.setCollideWorldBounds(true);

		this.player.play("player_down");
		this.dog.play("dog_down");

		// Collide with deep pond water & perimeter obstacles
		if (this.obstacles) {
			this.physics.add.collider(this.player, this.obstacles);
			this.physics.add.collider(this.dog, this.obstacles);
		}

		// 3. CAMERA & WORLD BOUNDS
		this.cameras.main.setBounds(0, 0, worldWidth, worldHeight);
		this.physics.world.setBounds(28, 60, worldWidth - 56, worldHeight - 88);
		this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
		this.cameras.main.setZoom(1);

		// 4. INPUTS (Arrows + WASD + E + Space)
		this.cursors = this.input.keyboard.createCursorKeys();
		this.wasd = this.input.keyboard.addKeys({
			up: Phaser.Input.Keyboard.KeyCodes.W,
			down: Phaser.Input.Keyboard.KeyCodes.S,
			left: Phaser.Input.Keyboard.KeyCodes.A,
			right: Phaser.Input.Keyboard.KeyCodes.D,
		});
		this.eKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
		this.playerSpeed = this.changed ? 210 : 155;

		// 5. PARTICLES (Fireflies & Joy bursts)
		if (!this.textures.exists("dreamMote")) {
			const g = this.add.graphics();
			g.fillStyle(0xffffff, 1);
			g.fillCircle(3, 3, 3);
			g.generateTexture("dreamMote", 6, 6);
			g.destroy();
		}

		this.dreamParticles = this.add
			.particles(0, 0, "dreamMote", {
				x: { min: 40, max: worldWidth - 40 },
				y: { min: 80, max: worldHeight - 40 },
				lifespan: 7000,
				speedY: { min: -18, max: -6 },
				speedX: { min: -12, max: 12 },
				scale: { start: 0.25, end: 0.65 },
				alpha: { start: 0, end: 0.6 },
				tint: [0xfff4c8, 0xffd596, 0xffbfa8],
				blendMode: "ADD",
				frequency: 220,
				maxParticles: 55,
			})
			.setDepth(95);

		if (!this.textures.exists("particleDot")) {
			const g = this.add.graphics();
			g.fillStyle(0xffffff, 1);
			g.fillCircle(4, 4, 4);
			g.generateTexture("particleDot", 8, 8);
			g.destroy();
		}

		this.joyParticles = this.add
			.particles(0, 0, "particleDot", {
				speed: { min: 35, max: 110 },
				scale: { start: 0.7, end: 0 },
				alpha: { start: 1, end: 0 },
				tint: [0xffe099, 0xffb3ba, 0xffffff],
				blendMode: "ADD",
				lifespan: 750,
				gravityY: -45,
				emitting: false,
			})
			.setDepth(98);

		// 6. COLLECTIBLES (5 Memory Keepsakes + Meadow Treats)
		this.buildCollectibles();

		// 7. SUNSET LIGHTING, CORRUPTION & VIGNETTE (Camera-locked)
		this.buildAtmosphereOverlays(width, height);

		// 8. DREAM TIMER (60 seconds)
		this.dreamTimer = this.time.addEvent({
			delay: 60000,
			callback: this.endDream,
			callbackScope: this,
		});

		// 9. HUD & WHISPERS
		this.buildHUD(width, height);
	}

	seededRandom(seed) {
		const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
		return x - Math.floor(x);
	}

	buildLandscape(worldWidth, worldHeight) {
		if (!this.textures.exists("dreamMeadowTerrain")) {
			const canvas = this.textures.createCanvas(
				"dreamMeadowTerrain",
				worldWidth,
				worldHeight
			);
			const ctx = canvas.context;

			// Base lush golden-hour meadow grass
			const baseGrad = ctx.createLinearGradient(0, 0, 0, worldHeight);
			baseGrad.addColorStop(0, "#6f9256");
			baseGrad.addColorStop(0.5, "#5c7d47");
			baseGrad.addColorStop(1, "#48653c");
			ctx.fillStyle = baseGrad;
			ctx.fillRect(0, 0, worldWidth, worldHeight);

			// Soft organic sunlit patches and moss shadows
			for (let i = 0; i < 65; i++) {
				const rx = this.seededRandom(i + 1) * worldWidth;
				const ry = this.seededRandom(i + 101) * worldHeight;
				const rad = 55 + this.seededRandom(i + 201) * 110;
				const isSunlit = i % 2 === 0;
				const patch = ctx.createRadialGradient(rx, ry, 8, rx, ry, rad);
				patch.addColorStop(
					0,
					isSunlit ? "rgba(164, 186, 102, 0.24)" : "rgba(50, 74, 44, 0.22)"
				);
				patch.addColorStop(1, "rgba(0, 0, 0, 0)");
				ctx.fillStyle = patch;
				ctx.beginPath();
				ctx.arc(rx, ry, rad, 0, Math.PI * 2);
				ctx.fill();
			}

			// Subtle painted grass blades across the meadow
			for (let i = 0; i < 950; i++) {
				const gx = this.seededRandom(i * 3 + 11) * worldWidth;
				const gy = this.seededRandom(i * 3 + 17) * worldHeight;
				ctx.strokeStyle =
					i % 3 === 0
						? "rgba(176, 198, 114, 0.35)"
						: "rgba(44, 68, 39, 0.32)";
				ctx.lineWidth = 1.5;
				ctx.beginPath();
				ctx.moveTo(gx, gy);
				ctx.lineTo(gx - 2, gy - 5);
				ctx.moveTo(gx + 3, gy);
				ctx.lineTo(gx + 5, gy - 4);
				ctx.stroke();
			}

			// Winding soft earth path connecting sanctuary -> meadow -> pond & oak tree
			ctx.lineCap = "round";
			ctx.lineJoin = "round";
			ctx.strokeStyle = "rgba(173, 146, 102, 0.45)";
			ctx.lineWidth = 42;
			ctx.beginPath();
			ctx.moveTo(260, 265);
			ctx.quadraticCurveTo(420, 345, 560, 365);
			ctx.quadraticCurveTo(730, 385, 845, 455);
			ctx.stroke();

			ctx.beginPath();
			ctx.moveTo(560, 365);
			ctx.quadraticCurveTo(565, 515, 520, 625);
			ctx.stroke();

			ctx.beginPath();
			ctx.moveTo(560, 365);
			ctx.quadraticCurveTo(680, 290, 790, 240);
			ctx.stroke();

			// Stepping stones along the path
			const stones = [
				[315, 292, 11],
				[358, 312, 9],
				[406, 330, 12],
				[456, 346, 10],
				[506, 358, 11],
				[560, 366, 13],
				[618, 375, 10],
				[674, 388, 11],
				[732, 408, 10],
				[788, 430, 11],
				[838, 452, 10],
				[558, 420, 10],
				[554, 474, 11],
				[546, 530, 10],
				[534, 580, 12],
			];
			stones.forEach(([sx, sy, sr]) => {
				ctx.fillStyle = "rgba(95, 80, 58, 0.35)";
				ctx.beginPath();
				ctx.ellipse(sx + 1, sy + 2, sr, sr * 0.68, 0, 0, Math.PI * 2);
				ctx.fill();

				ctx.fillStyle = "#cfc3ad";
				ctx.beginPath();
				ctx.ellipse(sx, sy, sr, sr * 0.65, 0, 0, Math.PI * 2);
				ctx.fill();

				ctx.fillStyle = "#e4dac7";
				ctx.beginPath();
				ctx.ellipse(sx - 2, sy - 1, sr * 0.55, sr * 0.32, 0, 0, Math.PI * 2);
				ctx.fill();
			});

			// Cozy Quiet Room / Sunlit Porch Sanctuary (upper-left clearing)
			const roomX = 165;
			const roomY = 145;
			const roomW = 175;
			const roomH = 128;

			// Soft outer porch shadow
			ctx.fillStyle = "rgba(22, 26, 18, 0.32)";
			ctx.fillRect(roomX - 4, roomY + 4, roomW + 8, roomH + 8);

			// Warm honey-oak floorboards
			ctx.fillStyle = "#8a6242";
			ctx.fillRect(roomX, roomY, roomW, roomH);
			for (let py = roomY + 12; py < roomY + roomH; py += 16) {
				ctx.strokeStyle = "rgba(56, 35, 20, 0.38)";
				ctx.lineWidth = 1.5;
				ctx.beginPath();
				ctx.moveTo(roomX, py);
				ctx.lineTo(roomX + roomW, py);
				ctx.stroke();
			}
			// Porch border trim
			ctx.strokeStyle = "#5a3d27";
			ctx.lineWidth = 4;
			ctx.strokeRect(roomX, roomY, roomW, roomH);

			// Woven cream & rose-terracotta rug where you sit with Ru
			const rugX = roomX + 34;
			const rugY = roomY + 32;
			const rugW = 108;
			const rugH = 68;
			ctx.fillStyle = "#e6d3ba";
			ctx.fillRect(rugX, rugY, rugW, rugH);
			ctx.strokeStyle = "#b56a5b";
			ctx.lineWidth = 4;
			ctx.strokeRect(rugX + 5, rugY + 5, rugW - 10, rugH - 10);
			ctx.strokeStyle = "#d99d66";
			ctx.lineWidth = 1.5;
			ctx.strokeRect(rugX + 12, rugY + 12, rugW - 24, rugH - 24);

			// Cozy floor pillow / cushion on the rug
			ctx.fillStyle = "#c97b63";
			ctx.beginPath();
			ctx.ellipse(rugX + 28, rugY + 34, 15, 11, 0, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = "#dfa08a";
			ctx.beginPath();
			ctx.ellipse(rugX + 26, rugY + 32, 9, 6, 0, 0, Math.PI * 2);
			ctx.fill();

			// Shimmering Pond on the East side
			const pondX = 990;
			const pondY = 470;
			// Shoreline sand/stone ring
			ctx.fillStyle = "#988e6e";
			ctx.beginPath();
			ctx.ellipse(pondX, pondY, 152, 98, -0.08, 0, Math.PI * 2);
			ctx.fill();

			const pondGrad = ctx.createRadialGradient(
				pondX - 20,
				pondY - 15,
				20,
				pondX,
				pondY,
				145
			);
			pondGrad.addColorStop(0, "#46758c");
			pondGrad.addColorStop(0.65, "#3b657c");
			pondGrad.addColorStop(1, "#5c8c96");
			ctx.fillStyle = pondGrad;
			ctx.beginPath();
			ctx.ellipse(pondX, pondY, 140, 88, -0.08, 0, Math.PI * 2);
			ctx.fill();

			// Warm sunset reflection streaks on water
			ctx.fillStyle = "rgba(255, 214, 148, 0.25)";
			ctx.beginPath();
			ctx.ellipse(pondX - 25, pondY - 18, 65, 12, -0.08, 0, Math.PI * 2);
			ctx.fill();

			// Lilypads
			const lilies = [
				[pondX + 58, pondY - 22, 11],
				[pondX + 78, pondY - 8, 8],
				[pondX - 68, pondY + 28, 10],
			];
			lilies.forEach(([lx, ly, lr]) => {
				ctx.fillStyle = "#5f8c50";
				ctx.beginPath();
				ctx.arc(lx, ly, lr, 0.25, Math.PI * 2 - 0.25);
				ctx.lineTo(lx, ly);
				ctx.closePath();
				ctx.fill();
			});

			// Wildflower patches scattered thoughtfully
			const flowerColors = ["#fff9e6", "#f7cf70", "#d4a5e8", "#f4a5a5"];
			for (let i = 0; i < 160; i++) {
				const fx = 60 + this.seededRandom(i * 7 + 31) * (worldWidth - 120);
				const fy = 100 + this.seededRandom(i * 7 + 53) * (worldHeight - 160);
				// Avoid drawing wildflowers inside porch or pond
				const inPorch =
					fx > roomX - 15 &&
					fx < roomX + roomW + 15 &&
					fy > roomY - 15 &&
					fy < roomY + roomH + 15;
				const dxPond = (fx - pondX) / 158;
				const dyPond = (fy - pondY) / 104;
				if (inPorch || dxPond * dxPond + dyPond * dyPond < 1) continue;

				const color = flowerColors[i % flowerColors.length];
				ctx.fillStyle = color;
				ctx.beginPath();
				ctx.arc(fx, fy, 2.3, 0, Math.PI * 2);
				ctx.fill();
				if (i % 3 === 0) {
					ctx.fillStyle = "#f2be5c";
					ctx.beginPath();
					ctx.arc(fx, fy, 1, 0, Math.PI * 2);
					ctx.fill();
				}
			}

			canvas.refresh();
		}

		this.add
			.image(worldWidth / 2, worldHeight / 2, "dreamMeadowTerrain")
			.setDepth(0);

		// Diagonal warm sunbeam over the cozy rug
		const sunbeam = this.add
			.polygon(
				252,
				212,
				[
					[0, 0],
					[75, 0],
					[120, 95],
					[30, 95],
				],
				0xffe4a8,
				0.18
			)
			.setDepth(2);
		this.tweens.add({
			targets: sunbeam,
			alpha: { from: 0.14, to: 0.25 },
			duration: 3200,
			yoyo: true,
			repeat: -1,
			ease: "Sine.easeInOut",
		});

		// Animated pond shimmer ripples
		const ripple1 = this.add
			.ellipse(980, 466, 95, 22, 0xffe4b5, 0.16)
			.setDepth(1);
		const ripple2 = this.add
			.ellipse(1015, 488, 60, 14, 0xd8f0ff, 0.14)
			.setDepth(1);
		this.tweens.add({
			targets: [ripple1, ripple2],
			scaleX: 1.12,
			alpha: 0.06,
			duration: 2800,
			yoyo: true,
			repeat: -1,
			ease: "Sine.easeInOut",
		});

		// Physics obstacles (pond deep water + tree trunks)
		this.obstacles = this.physics.add.staticGroup();
		const pondCollider = this.add.zone(990, 472, 235, 130);
		this.physics.add.existing(pondCollider, true);
		this.obstacles.add(pondCollider);

		// Build reusable Tree & Lantern textures and place scenic landmarks
		this.createPropTextures();

		// Rustic wooden fence + warm lanterns along the north ridge
		for (let fx = 110; fx <= worldWidth - 110; fx += 96) {
			if (fx > 160 && fx < 360) continue; // Keep clear behind cozy porch
			const fence = this.add.image(fx, 86, "meadowFence").setDepth(4);
			fence.setAlpha(0.92);
		}

		const lanternSpots = [
			[352, 165],
			[670, 92],
			[980, 92],
			[845, 515],
		];
		lanternSpots.forEach(([lx, ly]) => {
			this.add.image(lx, ly, "meadowLantern").setDepth(5 + ly * 0.01);
			const glow = this.add
				.circle(lx, ly - 10, 26, 0xffd27a, 0.18)
				.setDepth(4);
			this.tweens.add({
				targets: glow,
				alpha: { from: 0.14, to: 0.28 },
				scale: { from: 0.95, to: 1.1 },
				duration: 1800 + (lx % 500),
				yoyo: true,
				repeat: -1,
			});
		});

		// Lush framing trees + signature Old Oak Tree
		const trees = [
			[90, 135, 1.0],
			[105, 420, 0.95],
			[85, 675, 1.1],
			[455, 105, 0.9],
			[840, 110, 1.0],
			[1165, 145, 1.05],
			[1195, 390, 0.95],
			[1175, 665, 1.1],
			[780, 710, 1.0],
			[290, 690, 0.95],
			[520, 565, 1.25], // Signature Old Oak Tree near photo keepsake
		];

		trees.forEach(([tx, ty, scale]) => {
			const tree = this.add
				.image(tx, ty, "meadowTree")
				.setOrigin(0.5, 0.85)
				.setScale(scale)
				.setDepth(5 + ty * 0.01);

			const trunkZone = this.add.zone(tx, ty - 6, 26 * scale, 16 * scale);
			this.physics.add.existing(trunkZone, true);
			this.obstacles.add(trunkZone);

			// Gentle canopy breeze sway
			this.tweens.add({
				targets: tree,
				angle: { from: -0.8, to: 0.8 },
				duration: 3400 + (tx % 900),
				yoyo: true,
				repeat: -1,
				ease: "Sine.easeInOut",
			});
		});
	}

	createPropTextures() {
		if (!this.textures.exists("meadowTree")) {
			const g = this.make.graphics({ add: false });
			// Ground shadow
			g.fillStyle(0x1e2b18, 0.28);
			g.fillEllipse(48, 86, 68, 22);
			// Trunk
			g.fillStyle(0x5b3f2b, 1);
			g.fillRoundedRect(40, 52, 16, 36, 4);
			g.fillStyle(0x745238, 1);
			g.fillRect(43, 54, 5, 32);
			// Layered leafy canopy
			g.fillStyle(0x375933, 1);
			g.fillCircle(48, 42, 30);
			g.fillCircle(28, 48, 20);
			g.fillCircle(68, 48, 20);
			g.fillStyle(0x4c7641, 1);
			g.fillCircle(48, 34, 26);
			g.fillCircle(31, 42, 16);
			g.fillCircle(65, 42, 16);
			g.fillStyle(0x789e55, 0.85);
			g.fillCircle(42, 26, 16);
			g.fillCircle(57, 30, 12);
			g.generateTexture("meadowTree", 96, 98);
			g.destroy();
		}

		if (!this.textures.exists("meadowFence")) {
			const g = this.make.graphics({ add: false });
			g.fillStyle(0x2b241c, 0.25);
			g.fillRect(6, 28, 84, 5);
			g.fillStyle(0x7a593d, 1);
			g.fillRect(8, 12, 80, 5);
			g.fillRect(8, 21, 80, 5);
			g.fillStyle(0x63462e, 1);
			g.fillRoundedRect(6, 4, 9, 28, 2);
			g.fillRoundedRect(44, 4, 9, 28, 2);
			g.fillRoundedRect(81, 4, 9, 28, 2);
			g.generateTexture("meadowFence", 96, 34);
			g.destroy();
		}

		if (!this.textures.exists("meadowLantern")) {
			const g = this.make.graphics({ add: false });
			g.fillStyle(0x4e3726, 1);
			g.fillRect(10, 14, 4, 22);
			g.fillRect(10, 10, 10, 3);
			g.fillStyle(0xffdf8e, 1);
			g.fillRoundedRect(16, 13, 8, 10, 2);
			g.lineStyle(1, 0x3b291d, 1);
			g.strokeRoundedRect(16, 13, 8, 10, 2);
			g.generateTexture("meadowLantern", 28, 38);
			g.destroy();
		}
	}

	createCollectibleTextures() {
		// 1. Ru's Collar Tag
		if (!this.textures.exists("keepsake_collar")) {
			const g = this.make.graphics({ add: false });
			g.fillStyle(0xc94a4a, 1);
			g.fillRoundedRect(5, 6, 14, 5, 2);
			g.fillStyle(0xf5c85c, 1);
			g.fillCircle(12, 15, 5);
			g.fillStyle(0xfff1b8, 1);
			g.fillCircle(11, 14, 2);
			g.generateTexture("keepsake_collar", 24, 24);
			g.destroy();
		}

		// 2. Worn Red Ball
		if (!this.textures.exists("keepsake_ball")) {
			const g = this.make.graphics({ add: false });
			g.fillStyle(0xd95757, 1);
			g.fillCircle(12, 12, 8);
			g.lineStyle(2, 0xf7e9d7, 0.9);
			g.strokeCircle(12, 12, 5);
			g.fillStyle(0xff9c9c, 0.8);
			g.fillCircle(9, 9, 2.5);
			g.generateTexture("keepsake_ball", 24, 24);
			g.destroy();
		}

		// 3. Peanut Butter Biscuit
		if (!this.textures.exists("keepsake_biscuit")) {
			const g = this.make.graphics({ add: false });
			g.fillStyle(0xd49450, 1);
			g.fillRoundedRect(5, 9, 14, 6, 3);
			g.fillCircle(6, 9, 3.5);
			g.fillCircle(6, 15, 3.5);
			g.fillCircle(18, 9, 3.5);
			g.fillCircle(18, 15, 3.5);
			g.fillStyle(0xf0bd7a, 1);
			g.fillRoundedRect(7, 10, 10, 3, 1.5);
			g.generateTexture("keepsake_biscuit", 24, 24);
			g.destroy();
		}

		// 4. Pressed Wildflower
		if (!this.textures.exists("keepsake_flower")) {
			const g = this.make.graphics({ add: false });
			g.lineStyle(2, 0x628c4c, 1);
			g.lineBetween(12, 21, 12, 11);
			g.fillStyle(0xd8b4f8, 1);
			g.fillCircle(12, 7, 3.5);
			g.fillCircle(8, 10, 3.5);
			g.fillCircle(16, 10, 3.5);
			g.fillCircle(12, 13, 3.5);
			g.fillStyle(0xffdf7a, 1);
			g.fillCircle(12, 10, 2.8);
			g.generateTexture("keepsake_flower", 24, 24);
			g.destroy();
		}

		// 5. Golden-Hour Photo Keepsake
		if (!this.textures.exists("keepsake_photo")) {
			const g = this.make.graphics({ add: false });
			g.fillStyle(0xf7f0e4, 1);
			g.fillRoundedRect(4, 3, 16, 18, 2);
			g.fillStyle(0xeba06e, 1);
			g.fillRect(6, 5, 12, 10);
			g.fillStyle(0x637d4a, 1);
			g.fillRect(6, 11, 12, 4);
			g.generateTexture("keepsake_photo", 24, 24);
			g.destroy();
		}

		// Golden Halo behind keepsakes
		if (!this.textures.exists("keepsakeHalo")) {
			const g = this.make.graphics({ add: false });
			g.fillStyle(0xffe08a, 0.32);
			g.fillCircle(16, 16, 14);
			g.fillStyle(0xfff4cc, 0.45);
			g.fillCircle(16, 16, 8);
			g.generateTexture("keepsakeHalo", 32, 32);
			g.destroy();
		}

		// Meadow Treat bone
		if (!this.textures.exists("treat")) {
			const g = this.make.graphics({ add: false });
			g.fillStyle(0xf5c987, 1);
			g.fillRoundedRect(4, 5, 12, 5, 2);
			g.fillCircle(5, 5, 2.5);
			g.fillCircle(5, 10, 2.5);
			g.fillCircle(15, 5, 2.5);
			g.fillCircle(15, 10, 2.5);
			g.generateTexture("treat", 20, 15);
			g.destroy();
		}
	}

	createAnimations() {
		if (!this.anims.exists("player_down")) {
			this.anims.create({
				key: "player_down",
				frames: this.anims.generateFrameNumbers("player", {
					start: 0,
					end: 5,
				}),
				frameRate: 10,
				repeat: -1,
			});
		}

		if (!this.anims.exists("player_up")) {
			this.anims.create({
				key: "player_up",
				frames: this.anims.generateFrameNumbers("player", {
					start: 6,
					end: 11,
				}),
				frameRate: 10,
				repeat: -1,
			});
		}

		if (!this.anims.exists("player_right")) {
			this.anims.create({
				key: "player_right",
				frames: this.anims.generateFrameNumbers("player", {
					start: 12,
					end: 17,
				}),
				frameRate: 10,
				repeat: -1,
			});
		}

		if (!this.anims.exists("player_left")) {
			this.anims.create({
				key: "player_left",
				frames: this.anims.generateFrameNumbers("player", {
					start: 18,
					end: 23,
				}),
				frameRate: 10,
				repeat: -1,
			});
		}

		if (!this.anims.exists("dog_down")) {
			this.anims.create({
				key: "dog_down",
				frames: this.anims.generateFrameNames("dog", {
					prefix: "walk_down_",
					start: 1,
					end: 2,
					suffix: ".png",
				}),
				frameRate: 6,
				repeat: -1,
			});
		}

		if (!this.anims.exists("dog_up")) {
			this.anims.create({
				key: "dog_up",
				frames: this.anims.generateFrameNames("dog", {
					prefix: "walk_up_",
					start: 1,
					end: 2,
					suffix: ".png",
				}),
				frameRate: 6,
				repeat: -1,
			});
		}

		if (!this.anims.exists("dog_side")) {
			this.anims.create({
				key: "dog_side",
				frames: this.anims.generateFrameNames("dog", {
					prefix: "walk_right_",
					start: 1,
					end: 4,
					suffix: ".png",
				}),
				frameRate: 6,
				repeat: -1,
			});
		}

		if (!this.anims.exists("dog_run")) {
			this.anims.create({
				key: "dog_run",
				frames: this.anims.generateFrameNames("dog", {
					prefix: "run_right_",
					start: 1,
					end: 4,
					suffix: ".png",
				}),
				frameRate: 10,
				repeat: -1,
			});
		}

		if (!this.anims.exists("dog_sit")) {
			this.anims.create({
				key: "dog_sit",
				frames: [
					{ key: "dog", frame: "sit_1.png" },
					{ key: "dog", frame: "sit_2.png" },
				],
				frameRate: 2,
				repeat: -1,
			});
		}

		if (!this.anims.exists("dog_sleep")) {
			this.anims.create({
				key: "dog_sleep",
				frames: [
					{ key: "dog", frame: "sleep_2.png" },
					{ key: "dog", frame: "sleep_1.png" },
				],
				frameRate: 1.2,
				repeat: -1,
			});
		}
	}

	buildCollectibles() {
		this.keepsakes = this.physics.add.group();

		const memorySpecs = [
			{
				key: "keepsake_collar",
				x: 252,
				y: 220,
				title: "Ru's Collar Tag",
				line: "Her little tag always jingled before she turned the corner.",
			},
			{
				key: "keepsake_ball",
				x: 560,
				y: 360,
				title: "Worn Red Ball",
				line: "Chewed soft at the seams. She never wanted to drop it.",
			},
			{
				key: "keepsake_biscuit",
				x: 790,
				y: 235,
				title: "Peanut Butter Biscuit",
				line: "She always sat extra tall when she heard the treat jar.",
			},
			{
				key: "keepsake_flower",
				x: 822,
				y: 540,
				title: "Pressed Wildflower",
				line: "Slow evening walks, nowhere in the world we had to be.",
			},
			{
				key: "keepsake_photo",
				x: 520,
				y: 632,
				title: "Sunlit Memory",
				line: "Even in a dream, being right here with you feels real.",
			},
		];

		memorySpecs.forEach((spec, idx) => {
			const halo = this.add
				.image(spec.x, spec.y + 4, "keepsakeHalo")
				.setDepth(6)
				.setAlpha(0.75);
			this.tweens.add({
				targets: halo,
				scale: { from: 0.9, to: 1.25 },
				alpha: { from: 0.45, to: 0.85 },
				duration: 1600 + idx * 180,
				yoyo: true,
				repeat: -1,
				ease: "Sine.easeInOut",
			});

			const item = this.keepsakes.create(spec.x, spec.y, spec.key);
			item.setDepth(6 + spec.y * 0.01);
			item.setData("memoryTitle", spec.title);
			item.setData("memoryLine", spec.line);
			item.setData("halo", halo);

			this.tweens.add({
				targets: item,
				y: spec.y - 4,
				duration: 1500 + idx * 150,
				yoyo: true,
				repeat: -1,
				ease: "Sine.easeInOut",
			});
		});

		this.physics.add.overlap(
			this.player,
			this.keepsakes,
			this.collectKeepsake,
			null,
			this
		);
		this.physics.add.overlap(
			this.dog,
			this.keepsakes,
			this.collectKeepsake,
			null,
			this
		);

		// Meadow treats that appear gently in the grass
		this.treats = this.physics.add.group();
		this.physics.add.overlap(
			this.player,
			this.treats,
			this.collectTreat,
			null,
			this
		);
		this.physics.add.overlap(
			this.dog,
			this.treats,
			this.collectTreat,
			null,
			this
		);
	}

	buildAtmosphereOverlays(width, height) {
		// Soft horizon golden-hour glow that shifts warmer then deeper as sun sets
		this.skyTint = this.add
			.rectangle(width / 2, height / 2, width, height, 0x181c3a, 0)
			.setScrollFactor(0)
			.setDepth(110);

		this.tweens.add({
			targets: this.skyTint,
			alpha: 0.42,
			duration: 60000,
			ease: "Linear",
		});

		// Warm horizon sun bar / glow at top edge
		this.horizonSun = this.add
			.ellipse(width / 2, -10, width * 0.9, 90, 0xffcc7a, 0.22)
			.setScrollFactor(0)
			.setDepth(108);

		this.tweens.add({
			targets: this.horizonSun,
			alpha: 0.04,
			y: 25,
			duration: 60000,
			ease: "Linear",
		});

		// Corruption overlay if player previously tried to change the dream
		if (this.changed) {
			this.corruptionOverlay = this.add
				.rectangle(width / 2, height / 2, width, height, 0xff2222, 0.1)
				.setScrollFactor(0)
				.setDepth(112);

			this.tweens.add({
				targets: this.corruptionOverlay,
				alpha: { from: 0.08, to: 0.22 },
				duration: 1100,
				yoyo: true,
				repeat: -1,
			});
		}

		// Memory vignette (camera-locked)
		if (!this.textures.exists("vignette")) {
			const vignetteCanvas = this.textures.createCanvas(
				"vignette",
				width,
				height
			);
			const vignetteCtx = vignetteCanvas.context;
			const centerX = width / 2;
			const centerY = height / 2;
			const grd = vignetteCtx.createRadialGradient(
				centerX,
				centerY,
				Math.min(width, height) * 0.34,
				centerX,
				centerY,
				Math.min(width, height) * 0.85
			);
			grd.addColorStop(0, "rgba(0,0,0,0)");
			grd.addColorStop(1, "rgba(8,6,12,0.62)");
			vignetteCtx.fillStyle = grd;
			vignetteCtx.fillRect(0, 0, width, height);
			vignetteCanvas.refresh();
		}

		this.add
			.image(width / 2, height / 2, "vignette")
			.setScrollFactor(0)
			.setDepth(120);

		// Opening fade-in
		this.fadeOverlay = this.add
			.rectangle(width / 2, height / 2, width, height, 0x09070c, 1)
			.setScrollFactor(0)
			.setDepth(150);

		this.tweens.add({
			targets: this.fadeOverlay,
			alpha: 0,
			duration: 1600,
			ease: "Power2",
		});
	}

	buildHUD(width, height) {
		// Opening whisper
		this.openingText = this.add
			.text(width / 2, height / 2 - 42, "It felt so real, like she was still here...", {
				fontFamily: '"Fraunces", Georgia, serif',
				fontStyle: "italic",
				fontSize: "16px",
				color: "#fff8eb",
				align: "center",
			})
			.setOrigin(0.5)
			.setScrollFactor(0)
			.setDepth(160)
			.setAlpha(0)
			.setShadow(0, 2, "rgba(0,0,0,0.85)", 6);

		this.time.delayedCall(600, () => {
			if (this.endingTriggered) return;
			this.tweens.add({
				targets: this.openingText,
				alpha: 1,
				duration: 1200,
				ease: "Power2",
			});
		});

		this.time.delayedCall(3800, () => {
			this.tweens.add({
				targets: this.openingText,
				alpha: 0,
				duration: 1200,
				ease: "Power2",
			});
		});

		// Subtle controls reminder at top-left
		this.controlsHint = this.add
			.text(14, 12, "Arrows / WASD: Walk  ·  E: Throw Ball", {
				fontFamily: '"Plus Jakarta Sans", Arial, sans-serif',
				fontSize: "11px",
				color: "#f2e8dc",
				backgroundColor: "rgba(14, 10, 18, 0.55)",
				padding: { x: 8, y: 4 },
			})
			.setScrollFactor(0)
			.setDepth(140)
			.setAlpha(0.9);

		// Clean Memory Keepsakes counter at top-right (tabular text, no pill clutter)
		this.memoryCounter = this.add
			.text(width - 14, 12, "Memories: 0 / 5", {
				fontFamily: '"Plus Jakarta Sans", Arial, sans-serif',
				fontSize: "11px",
				fontStyle: "500",
				color: "#ffe7bd",
				backgroundColor: "rgba(14, 10, 18, 0.58)",
				padding: { x: 9, y: 4 },
			})
			.setOrigin(1, 0)
			.setScrollFactor(0)
			.setDepth(140);

		// Gentle Memory Whisper toast at bottom when picking up a keepsake
		this.whisperTitle = this.add
			.text(width / 2, height - 48, "", {
				fontFamily: '"Fraunces", Georgia, serif',
				fontSize: "14px",
				fontStyle: "600",
				color: "#ffe5b4",
				align: "center",
			})
			.setOrigin(0.5)
			.setScrollFactor(0)
			.setDepth(145)
			.setAlpha(0)
			.setShadow(0, 2, "rgba(0,0,0,0.9)", 6);

		this.whisperLine = this.add
			.text(width / 2, height - 28, "", {
				fontFamily: '"Plus Jakarta Sans", Arial, sans-serif',
				fontSize: "11px",
				color: "#f7efe6",
				backgroundColor: "rgba(14, 10, 18, 0.68)",
				padding: { x: 10, y: 4 },
				align: "center",
			})
			.setOrigin(0.5)
			.setScrollFactor(0)
			.setDepth(145)
			.setAlpha(0);

		// Subtle sit prompt when near Ru
		this.sitPrompt = this.add
			.text(width / 2, 46, "", {
				fontFamily: '"Fraunces", Georgia, serif',
				fontStyle: "italic",
				fontSize: "14px",
				color: "#fff7ea",
				backgroundColor: "rgba(14, 10, 18, 0.66)",
				padding: { x: 12, y: 5 },
			})
			.setOrigin(0.5)
			.setScrollFactor(0)
			.setDepth(145)
			.setAlpha(0);
	}

	update(_time, delta) {
		if (this.endingTriggered) return;

		const progress = this.dreamTimer.getProgress();

		// Gently spawn extra meadow treats after 20% time passed
		if (progress > 0.2 && this.treats.countActive(true) < 3) {
			if (Math.random() < 0.004 + progress * 0.006) {
				this.spawnTreat();
			}
		}

		// Player movement (Arrows + WASD, normalized diagonals)
		this.player.setVelocity(0);
		const prevX = this.player.x;
		const prevY = this.player.y;

		const leftDown = this.cursors.left.isDown || this.wasd.left.isDown;
		const rightDown = this.cursors.right.isDown || this.wasd.right.isDown;
		const upDown = this.cursors.up.isDown || this.wasd.up.isDown;
		const downDown = this.cursors.down.isDown || this.wasd.down.isDown;

		let vx = 0;
		let vy = 0;
		if (leftDown) vx -= 1;
		if (rightDown) vx += 1;
		if (upDown) vy -= 1;
		if (downDown) vy += 1;

		const isSitting =
			Phaser.Math.Distance.Between(
				this.player.x,
				this.player.y,
				this.dog.x,
				this.dog.y
			) < 95 && this.cursors.space.isDown;

		if ((vx !== 0 || vy !== 0) && !isSitting) {
			const len = Math.hypot(vx, vy);
			this.player.setVelocity(
				(vx / len) * this.playerSpeed,
				(vy / len) * this.playerSpeed
			);

			if (Math.abs(vx) >= Math.abs(vy)) {
				this.facingDir = vx < 0 ? "left" : "right";
				this.lastPlayerAnim = vx < 0 ? "player_left" : "player_right";
			} else {
				this.facingDir = vy < 0 ? "up" : "down";
				this.lastPlayerAnim = vy < 0 ? "player_up" : "player_down";
			}
			this.player.anims.play(this.lastPlayerAnim, true);
		} else {
			this.player.anims.play(this.lastPlayerAnim, true);
			this.player.anims.pause();
		}

		// Update player shadow and y-based depth
		this.playerShadow.setPosition(this.player.x, this.player.y + 17);
		this.player.setDepth(5 + this.player.y * 0.01);

		const moved =
			Math.abs(this.player.x - prevX) + Math.abs(this.player.y - prevY);
		this.totalMovement += moved;

		// Frantic detection when rushing nonstop near sunset without resting
		if (progress > 0.82 && this.sitTimer < 1000 && this.totalMovement > 4500) {
			this.isFrantic = true;
		} else if (this.totalMovement > 9500 && this.sitTimer < 500) {
			this.isFrantic = true;
		} else {
			this.isFrantic = false;
		}

		if (this.isFrantic && this.bgMusic) {
			this.bgMusic.setDetune(Math.sin(this.time.now / 200) * 120);
			this.bgMusic.setRate(1.04);
		} else if (this.bgMusic) {
			this.bgMusic.setDetune(0);
			this.bgMusic.setRate(1.0);
		}

		// Throw ball mechanic (press E) - throws in facing direction
		if (Phaser.Input.Keyboard.JustDown(this.eKey) && !this.ball && !isSitting) {
			const dirVectors = {
				left: { x: -240, y: -60 },
				right: { x: 240, y: -60 },
				up: { x: 0, y: -220 },
				down: { x: 0, y: 200 },
			};
			const vec = dirVectors[this.facingDir] || dirVectors.right;

			this.ballShadow = this.add
				.ellipse(this.player.x, this.player.y + 14, 14, 6, 0x161b12, 0.35)
				.setDepth(5);
			this.ball = this.add.circle(
				this.player.x,
				this.player.y,
				7,
				0xe86b6b
			);
			this.ball.setStrokeStyle(1.5, 0xfff2e2);
			this.physics.add.existing(this.ball);
			this.ball.body.setCollideWorldBounds(true);
			this.ball.body.setBounce(0.65, 0.65);
			this.ball.body.setDrag(120, 120);
			this.ball.body.setVelocity(vec.x, vec.y);
			this.ballTime = 0;
			this.throwCount++;
			this.playSoftChime(523.25, 0.04, 0.25);
		}

		if (this.ball) {
			this.ballTime += delta;
			this.ball.setDepth(5 + this.ball.y * 0.01);
			if (this.ballShadow) {
				this.ballShadow.setPosition(this.ball.x, this.ball.y + 8);
			}
			// Auto-clean up if ball sits untouched for 9s
			if (this.ballTime > 9000) {
				this.destroyBall();
			}
		}

		// Ru's AI & Animations
		const targetX = this.ball ? this.ball.x : this.player.x;
		const targetY = this.ball ? this.ball.y : this.player.y;
		const distToTarget = Phaser.Math.Distance.Between(
			this.dog.x,
			this.dog.y,
			targetX,
			targetY
		);

		const stopDist = this.ball ? 22 : isSitting ? 28 : 54;

		if (distToTarget > stopDist) {
			const dogSpeed = this.ball ? 185 : isSitting ? 90 : 138;
			this.physics.moveTo(this.dog, targetX, targetY, dogSpeed);
		} else {
			this.dog.body.setVelocity(0);

			if (this.ball && distToTarget <= 24) {
				this.joyParticles.emitParticleAt(this.dog.x, this.dog.y - 6, 12);
				this.spawnHeartAt(this.dog.x, this.dog.y - 16);
				this.playSoftChime(659.25, 0.05, 0.35);
				this.destroyBall();
			}
		}

		// Ru animation selection (run / walk / sit / sleep)
		const dvx = this.dog.body.velocity.x;
		const dvy = this.dog.body.velocity.y;
		const dogSpeedNow = Math.hypot(dvx, dvy);

		if (dogSpeedNow > 12) {
			if (Math.abs(dvx) >= Math.abs(dvy)) {
				this.dog.play(this.ball ? "dog_run" : "dog_side", true);
				this.dog.setFlipX(dvx < 0);
			} else {
				this.dog.setFlipX(false);
				this.dog.play(dvy > 0 ? "dog_down" : "dog_up", true);
			}
		} else if (isSitting) {
			this.dog.setFlipX(false);
			if (this.sitTimer > 2200) {
				this.dog.play("dog_sleep", true);
			} else {
				this.dog.play("dog_sit", true);
			}
		} else {
			this.dog.setFlipX(false);
			this.dog.play("dog_sit", true);
		}

		this.dogShadow.setPosition(this.dog.x, this.dog.y + 12);
		this.dog.setDepth(5 + this.dog.y * 0.01);

		// Sit with Ru mechanic (Hold SPACE when near Ru)
		const distToRu = Phaser.Math.Distance.Between(
			this.player.x,
			this.player.y,
			this.dog.x,
			this.dog.y
		);

		if (distToRu < 95 && this.cursors.space.isDown) {
			this.sitTimer += delta;

			// Gently zoom camera closer while sitting together
			const targetZoom = 1 + Math.min(this.sitTimer / 5000, 1) * 0.12;
			this.cameras.main.setZoom(
				Phaser.Math.Linear(this.cameras.main.zoom, targetZoom, 0.04)
			);

			if (this.sitTimer > 600) {
				const sitPct = Math.min(Math.floor((this.sitTimer / 5000) * 100), 100);
				this.sitPrompt.setText(`Just being present... ${sitPct}%`);
				this.sitPrompt.setAlpha(0.92);

				if (Math.random() < 0.08) {
					this.spawnHeartAt(
						this.dog.x + (Math.random() - 0.5) * 28,
						this.dog.y - 16
					);
				}
			}

			if (this.sitTimer >= 5000) {
				this.triggerTrueEndingFromDream();
			}
		} else {
			this.sitTimer = 0;
			if (this.cameras.main.zoom !== 1) {
				this.cameras.main.setZoom(
					Phaser.Math.Linear(this.cameras.main.zoom, 1, 0.06)
				);
			}

			if (distToRu < 95) {
				this.nearRuTimer += delta;
			} else {
				this.nearRuTimer = 0;
			}

			if (this.nearRuTimer > 900) {
				this.sitPrompt.setText("Hold SPACE to sit with Ru");
				this.sitPrompt.setAlpha(0.8);
			} else {
				this.sitPrompt.setAlpha(0);
			}
		}

		// Update counter
		const treatSuffix =
			this.treatsCollected > 0 ? `  ·  Treats: ${this.treatsCollected}` : "";
		this.memoryCounter.setText(
			`Memories: ${this.memoriesCollected} / ${this.totalMemories}${treatSuffix}`
		);
	}

	destroyBall() {
		if (this.ball) {
			this.ball.destroy();
			this.ball = null;
		}
		if (this.ballShadow) {
			this.ballShadow.destroy();
			this.ballShadow = null;
		}
	}

	spawnHeartAt(x, y) {
		const heart = this.add
			.text(x, y, "♥", { fontSize: "14px", color: "#ffb8c0" })
			.setOrigin(0.5)
			.setDepth(100);
		this.tweens.add({
			targets: heart,
			y: y - 34,
			alpha: 0,
			duration: 1600,
			ease: "Power1",
			onComplete: () => heart.destroy(),
		});
	}

	collectKeepsake(_collector, item) {
		if (!item.active) return;
		const title = item.getData("memoryTitle");
		const line = item.getData("memoryLine");
		const halo = item.getData("halo");

		this.joyParticles.emitParticleAt(item.x, item.y, 14);
		this.spawnHeartAt(this.dog.x, this.dog.y - 16);
		this.playSoftChime(587.33, 0.05, 0.45);

		if (halo) halo.destroy();
		item.destroy();

		this.memoriesCollected++;
		this.showMemoryWhisper(title, line);
	}

	showMemoryWhisper(title, line) {
		this.tweens.killTweensOf([this.whisperTitle, this.whisperLine]);
		this.whisperTitle.setText(title).setAlpha(0);
		this.whisperLine.setText(line).setAlpha(0);

		this.tweens.add({
			targets: [this.whisperTitle, this.whisperLine],
			alpha: 1,
			duration: 450,
			ease: "Power2",
			onComplete: () => {
				this.tweens.add({
					targets: [this.whisperTitle, this.whisperLine],
					alpha: 0,
					duration: 900,
					delay: 3400,
					ease: "Power2",
				});
			},
		});
	}

	spawnTreat() {
		// Spawn safely inside meadow bounds, avoiding the pond
		let x = Phaser.Math.Between(120, this.worldWidth - 120);
		let y = Phaser.Math.Between(140, this.worldHeight - 100);
		const dxPond = (x - 990) / 170;
		const dyPond = (y - 470) / 115;
		if (dxPond * dxPond + dyPond * dyPond < 1) {
			x = 640;
			y = 430;
		}

		const treat = this.treats.create(x, y, "treat");
		treat.setDepth(6 + y * 0.01);
		treat.setAlpha(0);
		this.tweens.add({ targets: treat, alpha: 1, duration: 500 });
	}

	collectTreat(_collector, treat) {
		if (!treat.active) return;
		this.joyParticles.emitParticleAt(treat.x, treat.y, 8);
		this.spawnHeartAt(this.dog.x, this.dog.y - 14);
		this.playSoftChime(698.46, 0.04, 0.3);
		treat.destroy();
		this.treatsCollected++;
	}

	playSoftChime(freq, peakGain = 0.045, dur = 0.35) {
		try {
			const ctx = this.sound.context;
			if (!ctx) return;
			if (ctx.state === "suspended") ctx.resume();
			const now = ctx.currentTime;
			const osc = ctx.createOscillator();
			const gain = ctx.createGain();
			osc.type = "triangle";
			osc.frequency.setValueAtTime(freq, now);
			gain.gain.setValueAtTime(0.001, now);
			gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.03);
			gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
			osc.connect(gain);
			gain.connect(ctx.destination);
			osc.start(now);
			osc.stop(now + dur + 0.02);
		} catch (_e) {
			// Ignore audio errors
		}
	}

	triggerTrueEndingFromDream() {
		if (this.endingTriggered) return;
		this.endingTriggered = true;
		this.dreamTimer.remove(false);
		this.sitPrompt.setAlpha(0);

		const width = this.scale.width;
		const height = this.scale.height;

		// Pan camera gently out as the dream pans out before waking up
		this.cameras.main.zoomTo(0.84, 2400, "Sine.easeInOut");

		const whisper = this.add
			.text(width / 2, height / 2 - 46, '"No... I wouldn\'t change a thing."', {
				fontFamily: '"Fraunces", Georgia, serif',
				fontStyle: "italic",
				fontSize: "18px",
				color: "#fff8ed",
			})
			.setOrigin(0.5)
			.setScrollFactor(0)
			.setDepth(190)
			.setAlpha(0)
			.setShadow(0, 2, "rgba(0,0,0,0.9)", 6);

		this.tweens.add({
			targets: whisper,
			alpha: 1,
			duration: 1100,
			ease: "Power2",
		});

		if (this.bgMusic) {
			this.tweens.add({
				targets: this.bgMusic,
				volume: 0,
				duration: 2400,
				ease: "Power2",
			});
		}

		const endFade = this.add
			.rectangle(width / 2, height / 2, width, height, 0x000000, 0)
			.setScrollFactor(0)
			.setDepth(200);

		this.tweens.add({
			targets: endFade,
			alpha: 1,
			duration: 2200,
			delay: 900,
			ease: "Power2",
			onComplete: () => {
				if (this.bgMusic) this.bgMusic.stop();
				this.scene.start("TrueEndingScene");
			},
		});
	}

	endDream() {
		if (this.endingTriggered) return;
		this.endingTriggered = true;

		const width = this.scale.width;
		const height = this.scale.height;
		const endFade = this.add
			.rectangle(width / 2, height / 2, width, height, 0x000000, 0)
			.setScrollFactor(0)
			.setDepth(200);

		if (this.bgMusic) {
			this.tweens.add({
				targets: this.bgMusic,
				volume: 0,
				duration: 2600,
				ease: "Power2",
			});
		}

		this.tweens.add({
			targets: endFade,
			alpha: 1,
			duration: 2600,
			ease: "Power2",
			onComplete: () => {
				if (this.bgMusic) this.bgMusic.stop();
				this.scene.start("ChoiceScene", {
					changed: this.changed,
					isFrantic: this.isFrantic,
				});
			},
		});
	}
}
