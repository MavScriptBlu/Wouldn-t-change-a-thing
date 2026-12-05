/** @format */

class DreamScene extends Phaser.Scene {
	constructor() {
		super("DreamScene");
	}

	init(data) {
		this.changed = data.changed || false;
	}

	preload() {
		// CARD 4: The Heartbeat - Background Music
		this.load.audio("dreamMusic", "assets/lofi-girl-lofi-hiphop-beats-328177.mp3");

		// MavScript: 1264 x 848, 6 cols x 4 rows
		this.load.spritesheet("player", "assets/MavScriptSpritesheet.PNG", {
			frameWidth: 170, // 1264 / 6 rounded
			frameHeight: 220, // 848 / 4
		});

		// Ru: Using texture atlas for variable frame sizes
		this.load.atlas("dog", "assets/RuAtlas.png", "assets/RuAtlas.json");
	}

	create() {
		// Get the dynamic width and height
		const width = this.scale.width;
		const height = this.scale.height;

		// World dimensions (match the physics world bounds set later)
		const worldWidth = width * 1.5;
		const worldHeight = height * 1.5;

		// Create dreamy gradient background
		const gradientCanvas = this.textures.createCanvas('dreamyBackground', worldWidth, worldHeight);
		const ctx = gradientCanvas.context;
		const gradient = ctx.createLinearGradient(0, 0, 0, worldHeight);

		// Soft sky blue → peachy → warm sunset → deep blue-grey
		gradient.addColorStop(0, '#87ceeb');     // Soft sky blue (top)
		gradient.addColorStop(0.35, '#ffd89b');  // Peachy
		gradient.addColorStop(0.7, '#de6262');   // Warm sunset
		gradient.addColorStop(1, '#2b5876');     // Deep blue-grey (bottom)

		ctx.fillStyle = gradient;
		ctx.fillRect(0, 0, worldWidth, worldHeight);
		gradientCanvas.refresh();

		const bg = this.add.image(worldWidth / 2, worldHeight / 2, 'dreamyBackground');
		bg.setDepth(0);

		// Dream atmosphere particles - floating light motes
		const particleGraphics = this.add.graphics();
		particleGraphics.fillStyle(0xffffff, 1);
		particleGraphics.fillCircle(3, 3, 3);
		particleGraphics.generateTexture('dreamMote', 6, 6);
		particleGraphics.destroy();

		this.dreamParticles = this.add.particles(0, 0, 'dreamMote', {
			x: { min: 0, max: width },
			y: height + 20,
			lifespan: 8000,
			speedY: { min: -30, max: -50 },
			speedX: { min: -15, max: 15 },
			scale: { start: 0.3, end: 0.6 },
			alpha: { start: 0.2, end: 0.6 },
			tint: [0xffffff, 0xffd89b, 0xffb3ba], // white, peachy, soft pink
			blendMode: 'ADD',
			frequency: 300,
			maxParticles: 40,
			angle: { min: -10, max: 10 },
			gravityY: 0,
			accelerationX: function() {
				return Math.sin(this.lifeT * 5) * 10; // Gentle horizontal sway
			}
		});
		this.dreamParticles.setDepth(3);

		// Ground fog layer - subtle white gradient at bottom
		const fogCanvas = this.textures.createCanvas('groundFog', worldWidth, worldHeight);
		const fogCtx = fogCanvas.context;
		const fogGradient = fogCtx.createLinearGradient(0, worldHeight * 0.7, 0, worldHeight);

		fogGradient.addColorStop(0, 'rgba(255, 255, 255, 0)');
		fogGradient.addColorStop(1, 'rgba(255, 255, 255, 0.3)');

		fogCtx.fillStyle = fogGradient;
		fogCtx.fillRect(0, 0, worldWidth, worldHeight);
		fogCanvas.refresh();

		const fog = this.add.image(worldWidth / 2, worldHeight / 2, 'groundFog');
		fog.setDepth(4);

		// CARD 4: Start the background music (the heartbeat of the memory)
		this.bgMusic = this.sound.add('dreamMusic', { loop: true, volume: 0.4 });
		this.bgMusic.play();

		// Create animations for player (6 cols x 4 rows = 24 frames)
		// Adjusted based on actual spritesheet:
		// Row 0 (frames 0-5): down
		// Row 1 (frames 6-11): up
		// Row 2 (frames 12-17): right
		// Row 3 (frames 18-23): left
		this.anims.create({
			key: "player_down",
			frames: this.anims.generateFrameNumbers("player", { start: 0, end: 5 }),
			frameRate: 10,
			repeat: -1,
		});

		this.anims.create({
			key: "player_up",
			frames: this.anims.generateFrameNumbers("player", { start: 6, end: 11 }),
			frameRate: 10,
			repeat: -1,
		});

		this.anims.create({
			key: "player_right",
			frames: this.anims.generateFrameNumbers("player", { start: 12, end: 17 }),
			frameRate: 10,
			repeat: -1,
		});

		this.anims.create({
			key: "player_left",
			frames: this.anims.generateFrameNumbers("player", { start: 18, end: 23 }),
			frameRate: 10,
			repeat: -1,
		});

		// Create animations for dog using texture atlas
		// CARD 2: Animation Setup - We use "dog_side" and flip for left/right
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

		// Player + Ru sprites
		// CARD 1: Much smaller scale for 640x360 resolution (RPG-style characters)
		this.player = this.physics.add.sprite(width / 2, height / 2, "player", 0);
		this.dog = this.physics.add.sprite(width / 2 + 30, height / 2 + 5, "dog", "idle_stand_right.png");

		// Scaled down to fit the smaller screen
		// PLAYER: Try 0.2 (Slightly smaller than before)
		this.player.setScale(0.2);
		// DOG: Try 0.07 (This is VERY small, which should fix the "Horse" issue)
		// If 0.07 is too small, try 0.1. If still too big, try 0.05.
		this.dog.setScale(0.07);

		// Characters at depth 10 (above sun and background)
		this.player.setDepth(10);
		this.dog.setDepth(10);

		// Remove debug tints - show actual sprite colors
		this.player.clearTint();
		this.dog.clearTint();

		// Start with down-facing animations
		this.player.play("player_down");
		this.dog.play("dog_down");

		// Track last direction for idle state
		this.lastPlayerAnim = "player_down";
		this.lastDogAnim = "dog_down";

		// CARD 1: Smooth cinematic camera with lerp (no zoom for 640x360)
		this.cameras.main.startFollow(this.player, true, 0.08, 0.08);

		// Set bounds for camera and physics world (using worldWidth/worldHeight from above)
		this.cameras.main.setBounds(0, 0, worldWidth, worldHeight);
		this.physics.world.setBounds(0, 0, worldWidth, worldHeight);

		// Keyboard input
		this.cursors = this.input.keyboard.createCursorKeys();

		// Movement speed
		this.playerSpeed = this.changed ? 220 : 160;

		// Corruption effects if player chose to change things
		if (this.changed) {
			this.corruptionOverlay = this.add.rectangle(
				width / 2,
				height / 2,
				width,
				height,
				0xff0000,
				0.15
			);
			this.corruptionOverlay.setDepth(8);

			// Pulsing red tint to show something is wrong
			this.tweens.add({
				targets: this.corruptionOverlay,
				alpha: { from: 0.15, to: 0.3 },
				duration: 1000,
				yoyo: true,
				repeat: -1,
			});
		}

		// Dream duration: 60 seconds
		// Store as property so we can track progress
		this.dreamTimer = this.time.addEvent({
			delay: 60000,
			callback: this.endDream,
			callbackScope: this,
		});

		this.sitTimer = 0;
		this.nearRuTimer = 0; // Track how long player has been near Ru

		// Fade-in effect - start black and fade to transparent
		this.fadeOverlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000);
		this.fadeOverlay.setDepth(100);
		this.tweens.add({
			targets: this.fadeOverlay,
			alpha: { from: 1, to: 0 },
			duration: 2000,
			ease: "Power2",
		});

		// Opening text that hints at this being a dream/memory
		this.openingText = this.add
			.text(width / 2, height / 2, "...", {
				fontFamily: "Arial",
				fontSize: 24,
				color: "#ffffff",
				align: "center",
			})
			.setOrigin(0.5)
			.setDepth(101)
			.setAlpha(0);

		// Fade in opening text, then fade out
		this.time.delayedCall(1000, () => {
			this.tweens.add({
				targets: this.openingText,
				alpha: 1,
				duration: 1500,
				ease: "Power2",
			});
		});

		this.time.delayedCall(4000, () => {
			this.tweens.add({
				targets: this.openingText,
				alpha: 0,
				duration: 1500,
				ease: "Power2",
			});
		});

		// Sun timer - visual representation of time passing
		// CARD 1: Smaller sun that stays behind characters
		this.sun = this.add.circle(50, 50, 20, 0xffdd44);
		this.sun.setDepth(1); // Behind characters (depth 10)
		this.tweens.add({
			targets: this.sun,
			x: width - 50,
			y: height - 50,
			duration: 60000,
			ease: "Linear",
		});

		// Sky color tint that darkens as sun sets
		this.skyTint = this.add.rectangle(width / 2, height / 2, width, height, 0x000033, 0);
		this.skyTint.setDepth(2); // Behind characters but in front of sun
		this.tweens.add({
			targets: this.skyTint,
			alpha: 0.4,
			duration: 60000,
			ease: "Linear",
		});

		// Ball mechanic
		this.ball = null;
		this.eKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
		this.throwCount = 0;

		// CARD 3: Create a simple texture for particles (small white circle)
		const graphics = this.add.graphics();
		graphics.fillStyle(0xffffff, 1);
		graphics.fillCircle(4, 4, 4);
		graphics.generateTexture('particleDot', 8, 8);
		graphics.destroy();

		// Create particle emitter for joy moments
		this.joyParticles = this.add.particles(0, 0, 'particleDot', {
			speed: { min: 50, max: 150 },
			scale: { start: 0.8, end: 0 },
			alpha: { start: 1, end: 0 },
			tint: [0xffaaaa, 0xffddaa, 0xffffaa], // Warm, joyful colors
			blendMode: 'ADD',
			lifespan: 800,
			gravityY: -50,
			emitting: false
		});
		this.joyParticles.setDepth(15);

		// --- SUBTLE DISTRACTIONS ---
		// 1. TREATS GROUP (Collection)
		// We'll use a physics group so we can detect touches
		this.treats = this.physics.add.group();

		// 2. PATROL ZONE (Waypoint)
		// A glowing circle that moves around
		this.patrolZone = this.add.circle(-100, -100, 40, 0x00ffff, 0.3); // Start off-screen
		this.physics.add.existing(this.patrolZone);
		this.patrolZone.body.setCircle(40); // Physics body matches shape
		this.patrolZone.setVisible(false);  // Hidden at start
		this.patrolZone.setDepth(5);

		// 3. OVERLAPS (The Collision Logic)
		// When Player touches a Treat -> run 'collectTreat'
		this.physics.add.overlap(this.player, this.treats, this.collectTreat, null, this);

		// When Player touches Patrol Zone -> run 'hitPatrol'
		this.physics.add.overlap(this.player, this.patrolZone, this.hitPatrol, null, this);

		// Action tracking for detecting frantic gameplay
		this.totalMovement = 0;
		this.isFrantic = false;

		// Visual feedback for sitting with Ru
		this.sitPrompt = this.add
			.text(width / 2, 50, "", {
				fontFamily: "Arial",
				fontSize: 18,
				color: "#ffffff",
				backgroundColor: "#00000088",
				padding: { x: 10, y: 5 },
			})
			.setOrigin(0.5)
			.setDepth(20)
			.setAlpha(0)
			.setScrollFactor(0);

		this.heartParticles = [];

		// Misleading objectives that appear at the start
		this.objectiveText = this.add
			.text(width / 2, 100, "", {
				fontFamily: "Arial",
				fontSize: 16,
				color: "#ffff88",
				backgroundColor: "#00000099",
				padding: { x: 15, y: 8 },
				align: "center",
			})
			.setOrigin(0.5)
			.setDepth(25)
			.setScrollFactor(0);

		// Show fake objectives that encourage activity
		this.time.delayedCall(2500, () => {
			this.objectiveText.setText(
				"Just like old times...\nPress E to throw the ball"
			);
			this.objectiveText.setAlpha(1);

			this.tweens.add({
				targets: this.objectiveText,
				alpha: 0,
				duration: 1000,
				delay: 4000,
			});
		});

		// Task counter in top right to encourage completionist behavior
		this.taskCounter = this.add
			.text(width - 50, 20, "", {
				fontFamily: "Arial",
				fontSize: 14,
				color: "#ffffff",
				backgroundColor: "#00000088",
				padding: { x: 8, y: 5 },
			})
			.setOrigin(1, 0)
			.setDepth(25)
			.setScrollFactor(0);

		this.tasksCompleted = 0;
		this.totalTasks = 15; // Fake number to make them think they need to do 15 things

		// CARD 2: Memory Vignette - dreams are fuzzy at the edges
		const vignetteCanvas = this.textures.createCanvas('vignette', width, height);
		const vignetteCtx = vignetteCanvas.context;
		const centerX = width / 2;
		const centerY = height / 2;
		const grd = vignetteCtx.createRadialGradient(centerX, centerY, Math.min(width, height) * 0.3, centerX, centerY, Math.min(width, height) * 0.8);

		grd.addColorStop(0, "rgba(0,0,0,0)");     // Transparent center
		grd.addColorStop(1, "rgba(0,0,0,0.7)");   // Dark edges

		vignetteCtx.fillStyle = grd;
		vignetteCtx.fillRect(0, 0, width, height);
		vignetteCanvas.refresh();

		// Add vignette and lock it to camera
		const vignetteImg = this.add.image(width / 2, height / 2, 'vignette');
		vignetteImg.setScrollFactor(0);
		vignetteImg.setDepth(90);
	}

	update(time, delta) {
		// 1. CALCULATE DREAM PROGRESS (0.0 to 1.0)
		const progress = this.dreamTimer.getProgress();

		// 2. SPAWN DISTRACTIONS (The "Internal Urge")
		// As progress gets closer to 1 (Sunset), chances increase.
		// We only spawn if there aren't too many already.

		// Treats: Start appearing after 30% time passed
		if (progress > 0.3 && this.treats.countActive(true) < 3) {
			// 1% chance per frame (increases with progress)
			if (Math.random() < (0.005 + progress * 0.01)) {
				this.spawnTreat();
			}
		}

		// Patrol Zones: Start appearing after 50% time passed
		if (progress > 0.5 && !this.patrolZone.visible) {
			// 0.5% chance per frame (increases with progress)
			if (Math.random() < (0.005 + progress * 0.01)) {
				this.spawnPatrolZone();
			}
		}

		// Reset velocity
		this.player.setVelocity(0);

		// Track previous position for movement detection
		const prevX = this.player.x;
		const prevY = this.player.y;

		// Movement and animation
		if (this.cursors.left.isDown) {
			this.player.setVelocityX(-this.playerSpeed);
			this.player.anims.play("player_left", true);
			this.lastPlayerAnim = "player_left";
		} else if (this.cursors.right.isDown) {
			this.player.setVelocityX(this.playerSpeed);
			this.player.anims.play("player_right", true);
			this.lastPlayerAnim = "player_right";
		} else if (this.cursors.up.isDown) {
			this.player.setVelocityY(-this.playerSpeed);
			this.player.anims.play("player_up", true);
			this.lastPlayerAnim = "player_up";
		} else if (this.cursors.down.isDown) {
			this.player.setVelocityY(this.playerSpeed);
			this.player.anims.play("player_down", true);
			this.lastPlayerAnim = "player_down";
		} else {
			// When not moving, stop on first frame of last direction
			this.player.anims.play(this.lastPlayerAnim, true);
			this.player.anims.pause();
		}

		// Track total movement for frantic detection
		const moved =
			Math.abs(this.player.x - prevX) + Math.abs(this.player.y - prevY);
		this.totalMovement += moved;

		// 3. FRANTIC AUDIO (The Anxiety)
		// If we are near the end (80%), force the "Frantic" mode
		// unless the player is sitting.
		if (progress > 0.8 && this.sitTimer < 1000) {
			this.isFrantic = true;
		} else if (this.totalMovement > 8000) {
			// Also frantic if moving too much
			this.isFrantic = true;
		} else {
			this.isFrantic = false;
		}

		// CARD 4: Audio Warping - Music gets anxious when player is frantic
		if (this.isFrantic && this.bgMusic) {
			// Warp the music - detune creates that "broken record" effect
			this.bgMusic.setDetune(Math.sin(this.time.now / 200) * 150);
			// Speed it up slightly for anxiety
			this.bgMusic.setRate(1.05);
		} else if (this.bgMusic) {
			// Keep music calm and normal
			this.bgMusic.setDetune(0);
			this.bgMusic.setRate(1.0);
		}

		// Show additional fake objectives as they progress
		if (this.throwCount === 5) {
			this.objectiveText.setText(
				"She always loved chasing the ball...\nKeep playing!"
			);
			this.objectiveText.setAlpha(1);
			this.tweens.add({
				targets: this.objectiveText,
				alpha: 0,
				duration: 1000,
				delay: 3000,
			});
		}

		if (this.totalMovement > 2000 && this.throwCount >= 8) {
			this.objectiveText.setText(
				"Remember all those walks together?\nExplore every corner!"
			);
			this.objectiveText.setAlpha(1);
			this.tweens.add({
				targets: this.objectiveText,
				alpha: 0,
				duration: 1000,
				delay: 3000,
			});
		}

		// If player is being too active (running around + throwing), mark as frantic
		if (this.throwCount > 10 || this.totalMovement > 5000) {
			this.isFrantic = true;
		}

		// Add glitch effects when in changed mode and being frantic
		if (this.changed && this.isFrantic && Math.random() < 0.02) {
			// Random screen shake
			this.cameras.main.shake(100, 0.005);

			// Occasional warning text
			if (Math.random() < 0.3) {
				const width = this.scale.width;
				const height = this.scale.height;
				const warning = this.add
					.text(Math.random() * width, Math.random() * height, "ERROR", {
						fontSize: 24,
						color: "#ff0000",
					})
					.setDepth(50);
				this.tweens.add({
					targets: warning,
					alpha: 0,
					duration: 500,
					onComplete: () => warning.destroy(),
				});
			}
		}

		// Ball throwing mechanic - press E to throw
		if (Phaser.Input.Keyboard.JustDown(this.eKey) && !this.ball) {
			const angle = this.player.flipX ? Math.PI : 0;
			const throwX = this.player.x + Math.cos(angle) * 100;
			const throwY = this.player.y - 50;

			this.ball = this.add.circle(this.player.x, this.player.y, 10, 0xff6b6b);
			this.physics.add.existing(this.ball);
			this.ball.body.setVelocity(Math.cos(angle) * 300, -200);
			this.throwCount++;

			// Increment fake task counter to encourage more throws
			if (this.tasksCompleted < this.totalTasks) {
				this.tasksCompleted++;
			}
		}

		// Ball physics - remove when off screen
		if (
			this.ball &&
			(this.ball.y > this.scale.height + 50 || this.ball.x < -50 || this.ball.x > this.scale.width + 50)
		) {
			this.ball.destroy();
			this.ball = null;
		}

		// CARD 3: The Brain - Ru's AI with proper velocity-based animations
		// 1. DETERMINE TARGET (ball or player)
		let targetX = this.ball ? this.ball.x : this.player.x;
		let targetY = this.ball ? this.ball.y : this.player.y;

		// 2. MOVE PHYSICS
		const currentDist = Phaser.Math.Distance.Between(
			this.dog.x,
			this.dog.y,
			targetX,
			targetY
		);

		// Stop limit: Don't get closer than 60px to player, or 25px to ball
		const stopDist = this.ball ? 25 : 60;

		if (currentDist > stopDist) {
			// Move towards target at speed 140
			this.physics.moveTo(this.dog, targetX, targetY, 140);
		} else {
			// Stop moving if close enough
			this.dog.body.setVelocity(0);

			// CARD 3: Catch Logic - Ru caught the ball! Joy particles!
			if (this.ball && currentDist <= 25) {
				this.joyParticles.emitParticleAt(this.dog.x, this.dog.y, 10);
				this.cameras.main.shake(100, 0.002);

				// Destroy the ball
				this.ball.destroy();
				this.ball = null;
			}
		}

		// 3. ANIMATION LOGIC (The "Brain")
		const vx = this.dog.body.velocity.x;
		const vy = this.dog.body.velocity.y;
		const speed = Math.sqrt(vx * vx + vy * vy); // Calculate total speed

		if (speed > 10) {
			// --- DOG IS MOVING ---

			// Check which direction is dominant (Horizontal vs Vertical)
			if (Math.abs(vx) > Math.abs(vy)) {
				// MOVING SIDEWAYS
				this.dog.play("dog_side", true);

				// Flip sprite if moving Left (negative X)
				this.dog.setFlipX(vx < 0);
			} else {
				// MOVING VERTICALLY
				this.dog.setFlipX(false); // Always unflip for up/down

				if (vy > 0) {
					this.dog.play("dog_down", true);
				} else {
					this.dog.play("dog_up", true);
				}
			}
		} else {
			// --- DOG IS STOPPED ---
			this.dog.anims.stop();
		}

		// Distance to Ru
		const dist = Phaser.Math.Distance.Between(
			this.player.x,
			this.player.y,
			this.dog.x,
			this.dog.y
		);

		// Sit/pet when close + holding space
		if (dist < 80 && this.cursors.space.isDown) {
			this.sitTimer += delta;

			// Only show visual feedback after sitting for 2 seconds (to keep it subtle)
			if (this.sitTimer > 2000) {
				const progress = Math.min(this.sitTimer / 5000, 1);
				this.sitPrompt.setText(
					`Just being present... ${Math.floor(progress * 100)}%`
				);
				this.sitPrompt.setAlpha(0.7);

				// Create gentle heart particles
				if (Math.random() < 0.1) {
					const heart = this.add.text(
						this.player.x + (Math.random() - 0.5) * 40,
						this.player.y - 20,
						"♥",
						{ fontSize: 16, color: "#ffaaaa" }
					);
					this.tweens.add({
						targets: heart,
						y: heart.y - 50,
						alpha: 0,
						duration: 2000,
						onComplete: () => heart.destroy(),
					});
				}
			}
		} else {
			this.sitTimer = 0;

			// Track proximity time to Ru
			if (dist < 80) {
				this.nearRuTimer += delta;
			} else {
				this.nearRuTimer = 0;
			}

			// Only show the sitting hint after being near for 1.5 seconds AND after player has tried active gameplay
			if (dist < 80 && this.nearRuTimer > 1500 && (this.throwCount >= 3 || this.totalMovement > 1000)) {
				this.sitPrompt.setText("Press SPACE");
				this.sitPrompt.setAlpha(0.5);
			} else {
				this.sitPrompt.setAlpha(0);
			}
		}

		// Update task counter display
		this.taskCounter.setText(
			`Activities: ${this.tasksCompleted}/${this.totalTasks}`
		);

		// Secret good ending: sit with Ru for 5 seconds
		if (this.sitTimer > 5000) {
			// Fade out music before transitioning
			if (this.bgMusic) {
				this.bgMusic.stop();
			}
			this.scene.start("TrueEndingScene");
		}
	}

	endDream() {
		// Fade to black before transitioning
		const width = this.scale.width;
		const height = this.scale.height;
		const endFade = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0);
		endFade.setDepth(200);

		// CARD 4: Fade out the music as the dream ends
		if (this.bgMusic) {
			this.tweens.add({
				targets: this.bgMusic,
				volume: 0,
				duration: 3000,
				ease: "Power2"
			});
		}

		this.tweens.add({
			targets: endFade,
			alpha: 1,
			duration: 3000,
			ease: "Power2",
			onComplete: () => {
				this.scene.start("ChoiceScene", {
					changed: this.changed,
					isFrantic: this.isFrantic,
				});
			},
		});
	}

	// --- SUBTLE DISTRACTION HELPERS ---

	spawnTreat() {
		const x = Phaser.Math.Between(100, 1500);
		const y = Phaser.Math.Between(100, 1100);

		// Create texture if needed (Bone shape)
		if (!this.textures.exists('treat')) {
			const g = this.make.graphics().fillStyle(0xffffff).fillRoundedRect(0, 0, 20, 10, 5);
			g.generateTexture('treat', 20, 10);
			g.destroy();
		}

		const treat = this.treats.create(x, y, 'treat');
		treat.setTint(0xffaaaa);
		treat.setDepth(5);

		// Gentle fade in
		treat.setAlpha(0);
		this.tweens.add({ targets: treat, alpha: 1, duration: 500 });
	}

	collectTreat(player, treat) {
		// Pop effect
		this.joyParticles.emitParticleAt(treat.x, treat.y, 5);
		treat.destroy();
	}

	spawnPatrolZone() {
		const x = Phaser.Math.Between(100, 1500);
		const y = Phaser.Math.Between(100, 1100);

		this.patrolZone.setPosition(x, y);
		this.patrolZone.setVisible(true);

		// Pulse effect (Visual "Hey, look here")
		this.tweens.add({
			targets: this.patrolZone,
			alpha: { from: 0.1, to: 0.4 },
			scale: { from: 1, to: 1.2 },
			duration: 1000,
			yoyo: true,
			repeat: -1
		});
	}

	hitPatrol(player, zone) {
		zone.setVisible(false);
		zone.setPosition(-100, -100);

		// Subtle screen shake (Satisfaction)
		this.cameras.main.shake(100, 0.001);
		this.joyParticles.emitParticleAt(player.x, player.y, 10);
	}
}
