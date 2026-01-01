// CutsceneScene class
class CutsceneScene extends Phaser.Scene {
    constructor() {
        super({ key: "CutsceneScene" });
    }

    preload() {
        // Tilemap and tileset
        this.load.tilemapTiledJSON("cutscene", "tiles/base.json");
        this.load.image("tiles", "tiles/walls_floor.png");

        // Player sprite for cutscene
        this.load.spritesheet("player_cutscene", "sprites/Unarmed_Idle_without_shadow.png", {
            frameWidth: 64,
            frameHeight: 64
        });

        this.load.audio("bgm_dungeon", "sounds/background.mp3");
    }

    create() {
        // Create tilemap
        const map = this.make.tilemap({ key: "cutscene" });
        const tileset = map.addTilesetImage("walls_floor", "tiles");

        // Background music: play once and reuse if it is already playing
        let existingBgm = this.sound.get("bgm_dungeon");

        if (existingBgm && existingBgm.isPlaying) {
            this.backgroundMusic = existingBgm;
        } else {
            this.backgroundMusic = this.sound.add("bgm_dungeon", {
                loop: true,
                volume: 0.15
            });
            this.backgroundMusic.play();
        }

        // Try to create the layer. If it does not exist, fall back to Tile Layer 1.
        let groundLayer = map.createLayer("Tile Layer 2", tileset, 0, 0);
        if (!groundLayer) {
            groundLayer = map.createLayer("Tile Layer 1", tileset, 0, 0);
        }

        // Collision for solid tiles (not really needed in cutscene, but kept safe)
        if (groundLayer) {
            groundLayer.setCollisionByProperty({ collides: true });
        }

        // Store for optional cleanup if needed later
        this.groundLayer = groundLayer;

        // Create player at specified position
        this.player = this.add.sprite(338, 152, "player_cutscene");
        this.player.setScale(2);
        this.player.setOrigin(0, 0);
        this.player.setDepth(10);

        // Player idle animation
        this.anims.create({
            key: "player_cutscene_idle",
            frames: this.anims.generateFrameNumbers("player_cutscene", { start: 0, end: 3 }),
            frameRate: 4,
            repeat: -1
        });
        this.player.play("player_cutscene_idle");

        // Player stats in cutscene
        this.playerStats = {
            life: 100,
            attack: 0,
            defense: 0
        };

        // UI
        this.createUI();

        // Life decrease timer (soul drain while you wait)
        this.lifeTimer = this.time.addEvent({
            delay: 10000, // 10 seconds
            callback: this.decreaseLife,
            callbackScope: this,
            loop: true
        });

        // Typewriter intro text
        this.startTypewriterText();

        // Choice state
        this.showingChoices = false;
        this.choiceButtons = [];
        this.blockChoices = false;

        // Allow skipping typewriter with any key
        this.input.keyboard.on("keydown", this.skipTypewriter, this);

        // Skip text on any mouse click
        this.input.on("pointerdown", this.skipTypewriter, this);
    }

    createUI() {
        // Player stats
        this.lifeText = this.add.text(20, 20, `Life: ${this.playerStats.life}`, {
            fontSize: "24px",
            fill: "#ff0000",
            fontFamily: "Arial"
        });
        this.lifeText.setDepth(100);

        this.playerStatsText = this.add.text(
            20,
            50,
            `Attack: ${this.playerStats.attack} | Defense: ${this.playerStats.defense}`,
            {
                fontSize: "20px",
                fill: "#ffffff",
                fontFamily: "Arial"
            }
        );
        this.playerStatsText.setDepth(100);

        // Story text area
        this.storyText = this.add.text(50, 330, "", {
            fontSize: "18px",
            fill: "#ffffff",
            fontFamily: "Arial",
            wordWrap: { width: 700 }
        });
        this.storyText.setDepth(100);
    }

    startTypewriterText() {
        const fullText =
            "You are a condemned prisoner cast into a cursed dungeon, left to die. " +
            "Rumors speak of a relic buried deep below, said to grant freedom and redemption. " +
            "But the dungeon itself feeds on your soul. Your life bar decreases with each step you take, " +
            "and every second you hesitate summons more horrors from the dark.\n\n" +
            "The only path is downward. The only hope is to risk everything for redemption, or perish nameless within the prison.";

        this.storyText.setText("");
        this.typewriterIndex = 0;
        this.typewriterText = fullText;

        this.typewriterTimer = this.time.addEvent({
            delay: 50,
            callback: this.typeNextCharacter,
            callbackScope: this,
            loop: true
        });
    }

    typeNextCharacter() {
        if (this.typewriterIndex < this.typewriterText.length) {
            this.storyText.setText(
                this.typewriterText.substring(0, this.typewriterIndex + 1)
            );
            this.typewriterIndex++;
        } else {
            if (this.typewriterTimer) {
                this.typewriterTimer.destroy();
                this.typewriterTimer = null;
            }
            this.showChoices();
        }
    }

    // Skip typewriter on any key press or mouse click
    skipTypewriter() {
        if (!this.typewriterText) {
            return;
        }

        if (
            this.typewriterIndex >= this.typewriterText.length &&
            this.showingChoices
        ) {
            return;
        }

        if (this.typewriterTimer) {
            this.typewriterTimer.destroy();
            this.typewriterTimer = null;
        }

        this.typewriterIndex = this.typewriterText.length;
        this.storyText.setText(this.typewriterText);

        this.showChoices();
    }

    showChoices() {
        if (this.blockChoices) {
            return;
        }

        if (this.showingChoices) {
            return;
        }

        this.showingChoices = true;

        // Choice: start the main game
        const breakOutButton = this.add.text(100, 500, "Break Out of Prison", {
            fontSize: "24px",
            fill: "#00ff00",
            fontFamily: "Arial",
            backgroundColor: "#000000",
            padding: { x: 20, y: 10 }
        });
        breakOutButton.setDepth(100);
        breakOutButton.setInteractive();
        breakOutButton.on("pointerdown", () => this.handleChoice("breakout"));
        breakOutButton.on("pointerover", () =>
            breakOutButton.setStyle({ fill: "#ffff00" })
        );
        breakOutButton.on("pointerout", () =>
            breakOutButton.setStyle({ fill: "#00ff00" })
        );

        // Choice: accept fate, loop back to choices after a delay
        const acceptFateButton = this.add.text(450, 500, "Accept Your Fate", {
            fontSize: "24px",
            fill: "#ff0000",
            fontFamily: "Arial",
            backgroundColor: "#000000",
            padding: { x: 20, y: 10 }
        });
        acceptFateButton.setDepth(100);
        acceptFateButton.setInteractive();
        acceptFateButton.on("pointerdown", () => this.handleChoice("accept"));
        acceptFateButton.on("pointerover", () =>
            acceptFateButton.setStyle({ fill: "#ffff00" })
        );
        acceptFateButton.on("pointerout", () =>
            acceptFateButton.setStyle({ fill: "#ff0000" })
        );

        this.choiceButtons = [breakOutButton, acceptFateButton];
    }

    handleChoice(choice) {
        if (choice === "breakout") {
            this.scene.start("GameScene");
            return;
        }

        if (choice === "accept") {
            this.blockChoices = true;

            this.hideChoices();

            this.acceptFateTimer = this.time.addEvent({
                delay: 5000,
                callback: () => {
                    this.blockChoices = false;
                    this.showChoices();
                },
                callbackScope: this,
                loop: false
            });
        }
    }

    hideChoices() {
        this.showingChoices = false;
        for (let button of this.choiceButtons) {
            button.destroy();
        }
        this.choiceButtons = [];
    }

    decreaseLife() {
        this.playerStats.life--;
        this.lifeText.setText(`Life: ${this.playerStats.life}`);

        if (this.playerStats.life <= 0) {
            this.showGameOver();
        }
    }

    showGameOver() {
        // Stop timers
        if (this.lifeTimer) {
            this.lifeTimer.destroy();
            this.lifeTimer = null;
        }
        if (this.typewriterTimer) {
            this.typewriterTimer.destroy();
            this.typewriterTimer = null;
        }
        if (this.acceptFateTimer) {
            this.acceptFateTimer.destroy();
            this.acceptFateTimer = null;
        }

        // Remove skip listeners
        this.input.keyboard.off("keydown", this.skipTypewriter, this);
        this.input.off("pointerdown", this.skipTypewriter, this);

        // Hide and destroy choice buttons
        this.hideChoices();

        // Destroy everything currently on screen
        this.children.removeAll(true);

        // Solid background for readability
        this.cameras.main.setBackgroundColor(0x000000);

        // Game over text
        const gameOverText = this.add.text(400, 300, "GAME OVER", {
            fontSize: "48px",
            fill: "#ff0000",
            fontFamily: "Arial"
        });
        gameOverText.setOrigin(0.5);
        gameOverText.setDepth(200);

        const restartText = this.add.text(400, 350, "Press SPACE to restart", {
            fontSize: "24px",
            fill: "#ffffff",
            fontFamily: "Arial"
        });
        restartText.setOrigin(0.5);
        restartText.setDepth(200);

        // Restart cutscene with SPACE
        this.spaceKey = this.input.keyboard.addKey(
            Phaser.Input.Keyboard.KeyCodes.SPACE
        );
        this.spaceKey.on("down", () => {
            this.scene.restart();
        });
    }
}


// GameScene class
class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: "GameScene" });

        // Screen and scale
        this.SCREEN_WIDTH = 800;
        this.SCREEN_HEIGHT = 608;
        this.SPRITE_SCALE = 2;

        // Player sprite frame size
        this.FRAME_SIZE = 64;

        // From your data
        this.PLAYER_FEET_Y = 44;
        this.PLAYER_LEFT_PADDING = 26;
        this.PLAYER_RIGHT_PADDING = 26;

        // Top padding of the visible body or head
        this.PLAYER_BODY_TOP_PADDING = 22;

        // Collision rectangle for the player (feet area), in world units
        const feetWorldY = this.PLAYER_FEET_Y * this.SPRITE_SCALE;
        this.PLAYER_COLLISION_WIDTH =
            (this.FRAME_SIZE - this.PLAYER_LEFT_PADDING - this.PLAYER_RIGHT_PADDING) *
            this.SPRITE_SCALE;
        this.PLAYER_COLLISION_HEIGHT = 8;

        this.PLAYER_COLLISION_OFFSET_X = this.PLAYER_LEFT_PADDING * this.SPRITE_SCALE;
        this.PLAYER_COLLISION_OFFSET_Y = feetWorldY - this.PLAYER_COLLISION_HEIGHT;

        // Objects
        this.OBJECT_BASE_FRACTION = 0.4;

        // Player movement
        this.PLAYER_SPEED = 3;
        this.lastDirection = "down";

        // Game state
        this.currentRoom = 1;

        this.INITIAL_PLAYER_LIFE = 100;
        this.playerLife = 100;

        this.INITIAL_PLAYER_ATTACK = 1;
        this.playerAttack = 1;

        this.INITIAL_PLAYER_DEFENSE = 1;
        this.playerDefense = 1;

        // Enemy stats and behavior
        this.INITIAL_SLIME_LIFE = 3;
        this.INITIAL_SLIME_ATTACK = 1;
        this.INITIAL_SLIME_DEFENSE = 1;
        this.SLIME_STAT_SCALING = { life: 1, attack: 1, defense: 1 };

        this.enemies = [];
        this.ENEMY_SPEED = 1;
        this.ENEMY_BATTLE_DISTANCE = 64;
        this.ENEMY_SPAWN_BASE_X = 318;
        this.ENEMY_SPAWN_BASE_Y = 80;
        this.ENEMY_SPAWN_INTERVAL = 3000;
        this.FIRST_ENEMY_DELAY = 5000;

        this.enemySpawnTimer = 0;
        this.firstEnemySpawned = false;

        // Battle state
        this.inBattle = false;
        this.currentEnemy = null;

        // Movement based life drain
        this.moveStepCounter = 0;
        this.STEPS_PER_LIFE = 10;

        // Placement helpers
        this.DOOR_CHECK_RADIUS = 128;

        // Decorative objects
        this.MAX_OBJECTS = 50;
        this.MAX_ATTEMPTS_PER_OBJECT = 10;

        this.randomObjects = [];

        this.objectTypes = [
            { name: "object1", width: 48, height: 80 },
            { name: "object2", width: 48, height: 64 },
            { name: "object3", width: 29, height: 88 },
            { name: "object4", width: 19, height: 27 },
            { name: "object5", width: 14, height: 19 },
            { name: "object6", width: 16, height: 24 }
        ];

        // Special objects
        this.specialObjects = [
            { name: "sword",  width: 16, height: 16, stat: "attack",  boost: 2 },
            { name: "shield", width: 15, height: 15, stat: "defense", boost: 2 },
            { name: "potion", width: 16, height: 16, stat: "life",    boost: 50 }
        ];
        this.specialObjectsPlaced = [];
        this.MAX_SPECIAL_OBJECT_ATTEMPTS = 1000;

        this.TILE_SIZE = 16;
    }

    preload() {
        // Tilemap and tileset
        this.load.tilemapTiledJSON("base", "tiles/base.json");
        this.load.image("tiles", "tiles/walls_floor.png");

        // Player idle spritesheet
        this.load.spritesheet("player_idle", "sprites/Unarmed_Idle_without_shadow.png", {
            frameWidth: 64,
            frameHeight: 64
        });

        // Player walk spritesheet
        this.load.spritesheet("player_walk", "sprites/Unarmed_Walk_without_shadow.png", {
            frameWidth: 64,
            frameHeight: 64
        });

        // Player attack spritesheet
        this.load.spritesheet("player_attack", "sprites/Sword_attack_without_shadow.png", {
            frameWidth: 64,
            frameHeight: 64
        });

        // Player death spritesheet
        this.load.spritesheet("player_death", "sprites/Unarmed_Death_without_shadow.png", {
            frameWidth: 64,
            frameHeight: 64
        });

        // Slime sprites
        this.load.spritesheet("slime", "sprites/Slime1_Walk_full.png", {
            frameWidth: 64,
            frameHeight: 64
        });
        this.load.spritesheet("slime_attack", "sprites/Slime1_Attack_full.png", {
            frameWidth: 64,
            frameHeight: 64
        });

        // Decorative objects
        this.objectTypes.forEach(type => {
            this.load.image(type.name, `objects/${type.name}.png`);
        });

        // Special objects
        this.specialObjects.forEach(special => {
            this.load.image(special.name, `objects/${special.name}.png`);
        });

        // Background music
        this.load.audio("bgm_dungeon", "sounds/background.mp3");

        // Attack swoosh sound
        this.load.audio("swoosh", "sounds/swoosh.mp3");
    }

    create() {
        // Tilemap and ground layer
        const map = this.make.tilemap({ key: "base" });
        const tileset = map.addTilesetImage("walls_floor", "tiles");
        this.groundLayer = map.createLayer("Tile Layer 1", tileset, 0, 0);

        this.groundLayer.setCollisionByProperty({ collides: true });

        // Find door tile rectangle
        this.doorRect = this.findDoorRect();

        // Player
        this.player = this.add.sprite(318, 416, "player_idle");
        this.player.setScale(this.SPRITE_SCALE);
        this.player.setOrigin(0, 0);
        this.player.setDepth(10);

        // Player animations
        this.anims.create({
            key: "player_idle_anim",
            frames: this.anims.generateFrameNumbers("player_idle", { start: 0, end: 3 }),
            frameRate: 4,
            repeat: -1
        });

        this.anims.create({
            key: "player_walk_down",
            frames: this.anims.generateFrameNumbers("player_walk", { start: 0, end: 5 }),
            frameRate: 8,
            repeat: -1
        });

        this.anims.create({
            key: "player_walk_left",
            frames: this.anims.generateFrameNumbers("player_walk", { start: 6, end: 11 }),
            frameRate: 8,
            repeat: -1
        });

        this.anims.create({
            key: "player_walk_right",
            frames: this.anims.generateFrameNumbers("player_walk", { start: 12, end: 17 }),
            frameRate: 8,
            repeat: -1
        });

        this.anims.create({
            key: "player_walk_up",
            frames: this.anims.generateFrameNumbers("player_walk", { start: 18, end: 23 }),
            frameRate: 8,
            repeat: -1
        });

        this.anims.create({
            key: "player_death_down",
            frames: this.anims.generateFrameNumbers("player_death", { start: 0, end: 3 }),
            frameRate: 4,
            repeat: 0
        });

        this.player.play("player_idle_anim");

        // Player attack animations
        this.anims.create({
            key: "player_attack_down",
            frames: this.anims.generateFrameNumbers("player_attack", { start: 0, end: 7 }),
            frameRate: 14,
            repeat: 0
        });

        this.anims.create({
            key: "player_attack_left",
            frames: this.anims.generateFrameNumbers("player_attack", { start: 8, end: 15 }),
            frameRate: 14,
            repeat: 0
        });

        this.anims.create({
            key: "player_attack_right",
            frames: this.anims.generateFrameNumbers("player_attack", { start: 16, end: 23 }),
            frameRate: 14,
            repeat: 0
        });

        this.anims.create({
            key: "player_attack_up",
            frames: this.anims.generateFrameNumbers("player_attack", { start: 24, end: 31 }),
            frameRate: 14,
            repeat: 0
        });

        // Slime animations
        this.anims.create({
            key: "slime_idle",
            frames: this.anims.generateFrameNumbers("slime", { start: 0, end: 3 }),
            frameRate: 4,
            repeat: -1
        });

        this.anims.create({
            key: "slime_attack_anim",
            frames: this.anims.generateFrameNumbers("slime_attack", { start: 0, end: 7 }),
            frameRate: 8,
            repeat: 0
        });

        // Input
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasdKeys = this.input.keyboard.addKeys("W,S,A,D");
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

        // Track last movement key pressed to resolve axis priority without diagonal
        this.input.keyboard.on("keydown", event => {
            const code = event.code;
            if (code === "ArrowUp" || code === "KeyW") {
                this.lastDirection = "up";
            } else if (code === "ArrowDown" || code === "KeyS") {
                this.lastDirection = "down";
            } else if (code === "ArrowLeft" || code === "KeyA") {
                this.lastDirection = "left";
            } else if (code === "ArrowRight" || code === "KeyD") {
                this.lastDirection = "right";
            }
        });

        // UI
        this.createUI();

        // Special objects
        this.createSpecialObjects();

        // Decorative objects
        this.createRandomObjects();
    }

    getPlayerCollisionRect(x, y) {
        return {
            x: x + this.PLAYER_COLLISION_OFFSET_X,
            y: y + this.PLAYER_COLLISION_OFFSET_Y,
            width: this.PLAYER_COLLISION_WIDTH,
            height: this.PLAYER_COLLISION_HEIGHT
        };
    }

    rectsOverlap(a, b) {
        return !(
            a.x + a.width <= b.x ||
            a.x >= b.x + b.width ||
            a.y + a.height <= b.y ||
            a.y >= b.y + b.height
        );
    }

    findDoorRect() {
        const tileSize = this.TILE_SIZE;

        for (let y = 0; y < this.groundLayer.layer.height; y++) {
            for (let x = 0; x < this.groundLayer.layer.width; x++) {
                const tile = this.groundLayer.getTileAt(x, y);
                if (tile && tile.properties && tile.properties.door === true) {
                    return {
                        x: x * tileSize,
                        y: y * tileSize,
                        width: tileSize,
                        height: tileSize
                    };
                }
            }
        }

        return null;
    }

    isPlayerTouchingDoor() {
        if (!this.doorRect || !this.player) return false;

        const scale = this.SPRITE_SCALE;
        const spriteWidth = this.FRAME_SIZE * scale;

        const headY = this.player.y + this.PLAYER_BODY_TOP_PADDING * scale;

        const centerX = this.player.x + spriteWidth / 2;
        const leftX = centerX - 16;
        const rightX = centerX + 16;

        const doorLeft = this.doorRect.x - 8;
        const doorRight = this.doorRect.x + this.doorRect.width + 8;
        const doorBottom = this.doorRect.y + this.doorRect.height;

        const headPointsX = [leftX, centerX, rightX];

        for (let x of headPointsX) {
            const overDoorHorizontally = x >= doorLeft && x <= doorRight;
            const headReachedOrPassedDoor = headY <= doorBottom;
            if (overDoorHorizontally && headReachedOrPassedDoor) {
                return true;
            }
        }

        return false;
    }

    createUI() {
        this.roomText = this.add.text(20, 10, `Room: ${this.currentRoom}`, {
            fontSize: "20px",
            fill: "#ffffff",
            fontFamily: "Arial"
        }).setDepth(100);

        this.playerStatsText = this.add.text(
            20,
            35,
            `Attack: ${this.playerAttack} | Defense: ${this.playerDefense}`,
            {
                fontSize: "16px",
                fill: "#ffffff",
                fontFamily: "Arial"
            }
        ).setDepth(100);

        this.lifeText = this.add.text(20, 60, `Life: ${this.playerLife}`, {
            fontSize: "20px",
            fill: "#ff0000",
            fontFamily: "Arial"
        }).setDepth(100);

        this.slimeStatsText = this.add.text(
            500,
            35,
            "",
            {
                fontSize: "16px",
                fill: "#ffffff",
                fontFamily: "Arial"
            }
        ).setDepth(100);
        this.slimeStatsText.setVisible(false);

        this.lifeBarBackground = this.add.graphics();
        this.lifeBarBackground.fillStyle(0x000000);
        this.lifeBarBackground.fillRect(20, 90, 200, 16);
        this.lifeBarBackground.setDepth(100);

        this.lifeBar = this.add.graphics().setDepth(100);

        this.updateLifeBar();
    }

    updateLifeBar() {
        this.lifeBar.clear();

        const lifePercent = Math.max(0, this.playerLife / this.INITIAL_PLAYER_LIFE);

        let color = 0x00ff00;
        if (lifePercent < 0.3) {
            color = 0xff0000;
        } else if (lifePercent < 0.6) {
            color = 0xffff00;
        }

        this.lifeBar.fillStyle(color);
        this.lifeBar.fillRect(20, 90, 200 * lifePercent, 16);
    }

    updateStatsDisplay() {
        this.playerStatsText.setText(
            `Attack: ${this.playerAttack} | Defense: ${this.playerDefense}`
        );
        this.lifeText.setText(`Life: ${this.playerLife}`);
    }

    updateEnemyStatsDisplay(enemy) {
        if (!enemy) {
            this.slimeStatsText.setVisible(false);
            return;
        }

        this.slimeStatsText.setText(
            `Enemy - Life: ${enemy.life}  Atk: ${enemy.attack}  Def: ${enemy.defense}`
        );
        this.slimeStatsText.setVisible(true);
    }

    checkTilemapCollisionPoint(x, y) {
        if (!this.groundLayer) return false;

        const tileX = Math.floor(x / this.TILE_SIZE);
        const tileY = Math.floor(y / this.TILE_SIZE);
        const tile = this.groundLayer.getTileAt(tileX, tileY);

        return tile && tile.properties && tile.properties.collides;
    }

    checkTileCollisionRect(rect) {
        return (
            this.checkTilemapCollisionPoint(rect.x, rect.y) ||
            this.checkTilemapCollisionPoint(rect.x + rect.width, rect.y) ||
            this.checkTilemapCollisionPoint(rect.x, rect.y + rect.height) ||
            this.checkTilemapCollisionPoint(rect.x + rect.width, rect.y + rect.height)
        );
    }

    checkDoorCollisionPoint(x, y) {
        if (!this.groundLayer) return false;

        const tileX = Math.floor(x / this.TILE_SIZE);
        const tileY = Math.floor(y / this.TILE_SIZE);
        const tile = this.groundLayer.getTileAt(tileX, tileY);

        return tile && tile.properties && tile.properties.door === true;
    }

    checkObjectCollisionRect(playerRect) {
        for (let obj of this.randomObjects) {
            const type = this.objectTypes.find(t => t.name === obj.type);
            if (!type) continue;

            const objectWidth = type.width * this.SPRITE_SCALE;
            const objectHeight = type.height * this.SPRITE_SCALE;

            const marginX = 4;
            const marginY = 4;

            const objRect = {
                x: obj.x + marginX,
                y: obj.y + marginY,
                width: objectWidth - marginX * 2,
                height: objectHeight - marginY * 2
            };

            if (this.rectsOverlap(playerRect, objRect)) {
                return true;
            }
        }
        return false;
    }

    isPositionEmpty(x, y, objectWidth, objectHeight) {
        if (
            this.checkTilemapCollisionPoint(x, y) ||
            this.checkTilemapCollisionPoint(x + objectWidth, y) ||
            this.checkTilemapCollisionPoint(x, y + objectHeight) ||
            this.checkTilemapCollisionPoint(x + objectWidth, y + objectHeight)
        ) {
            return false;
        }

        for (
            let checkX = x - this.DOOR_CHECK_RADIUS;
            checkX <= x + objectWidth + this.DOOR_CHECK_RADIUS;
            checkX += this.TILE_SIZE
        ) {
            for (
                let checkY = y - this.DOOR_CHECK_RADIUS;
                checkY <= y + objectHeight + this.DOOR_CHECK_RADIUS;
                checkY += this.TILE_SIZE
            ) {
                if (this.checkDoorCollisionPoint(checkX, checkY)) {
                    return false;
                }
            }
        }

        const playerRect = this.getPlayerCollisionRect(this.player.x, this.player.y);
        const objectRect = { x, y, width: objectWidth, height: objectHeight };
        if (this.rectsOverlap(playerRect, objectRect)) {
            return false;
        }

        for (let obj of this.specialObjectsPlaced) {
            const specialData = this.specialObjects.find(s => s.name === obj.type);
            if (!specialData) continue;

            const objWidth = specialData.width * this.SPRITE_SCALE;
            const objHeight = specialData.height * this.SPRITE_SCALE;

            const existingRect = {
                x: obj.x,
                y: obj.y,
                width: objWidth,
                height: objHeight
            };

            if (this.rectsOverlap(objectRect, existingRect)) {
                return false;
            }
        }

        for (let obj of this.randomObjects) {
            const type = this.objectTypes.find(t => t.name === obj.type);
            if (!type) continue;

            const objWidth = type.width * this.SPRITE_SCALE;
            const objHeight = type.height * this.SPRITE_SCALE;

            const existingRect = {
                x: obj.x,
                y: obj.y,
                width: objWidth,
                height: objHeight
            };

            if (this.rectsOverlap(objectRect, existingRect)) {
                return false;
            }
        }

        return true;
    }

    createRandomObjects() {
        for (let obj of this.randomObjects) {
            if (obj && obj.active) obj.destroy();
        }
        this.randomObjects = [];

        const maxPerType = Math.floor(this.MAX_OBJECTS / this.objectTypes.length);

        this.objectTypes.forEach(type => {
            let placed = 0;

            while (placed < maxPerType) {
                let attempts = 0;
                let objectPlaced = false;

                const width = type.width * this.SPRITE_SCALE;
                const height = type.height * this.SPRITE_SCALE;

                while (!objectPlaced && attempts < this.MAX_ATTEMPTS_PER_OBJECT) {
                    const x = Math.random() * (this.SCREEN_WIDTH - width);
                    const y = Math.random() * (this.SCREEN_HEIGHT - height);

                    if (this.isPositionEmpty(x, y, width, height)) {
                        const obj = this.add.sprite(x, y, type.name);
                        obj.setScale(this.SPRITE_SCALE);
                        obj.setOrigin(0, 0);
                        obj.setDepth(5);
                        obj.type = type.name;

                        this.randomObjects.push(obj);
                        placed++;
                        objectPlaced = true;
                    }

                    attempts++;
                }

                if (!objectPlaced) {
                    break;
                }
            }
        });
    }

    createSpecialObjects() {
        for (let obj of this.specialObjectsPlaced) {
            if (obj && obj.active) {
                obj.destroy();
            }
        }
        this.specialObjectsPlaced = [];

        this.specialObjects.forEach(special => {
            let placed = false;
            let attempts = 0;

            const width = special.width * this.SPRITE_SCALE;
            const height = special.height * this.SPRITE_SCALE;

            while (!placed && attempts < this.MAX_SPECIAL_OBJECT_ATTEMPTS) {
                const x = Math.random() * (this.SCREEN_WIDTH - width);
                const y = Math.random() * (this.SCREEN_HEIGHT - height);

                if (this.isPositionEmpty(x, y, width, height)) {
                    const obj = this.add.sprite(x, y, special.name);
                    obj.setScale(this.SPRITE_SCALE);
                    obj.setOrigin(0, 0);
                    obj.setDepth(6);
                    obj.type = special.name;

                    this.specialObjectsPlaced.push(obj);
                    placed = true;
                }

                attempts++;
            }
        });
    }

    checkSpecialObjectCollection(playerRect) {
        for (let i = this.specialObjectsPlaced.length - 1; i >= 0; i--) {
            const obj = this.specialObjectsPlaced[i];
            const specialData = this.specialObjects.find(s => s.name === obj.type);
            if (!specialData) continue;

            const objectWidth = specialData.width * this.SPRITE_SCALE;
            const objectHeight = specialData.height * this.SPRITE_SCALE;

            const objRect = {
                x: obj.x,
                y: obj.y,
                width: objectWidth,
                height: objectHeight
            };

            if (this.rectsOverlap(playerRect, objRect)) {
                if (specialData.stat === "attack") {
                    this.playerAttack += specialData.boost;
                } else if (specialData.stat === "defense") {
                    this.playerDefense += specialData.boost;
                } else if (specialData.stat === "life") {
                    this.playerLife += specialData.boost;
                    if (this.playerLife > this.INITIAL_PLAYER_LIFE) {
                        this.playerLife = this.INITIAL_PLAYER_LIFE;
                    }
                }

                obj.destroy();
                this.specialObjectsPlaced.splice(i, 1);
                this.updateStatsDisplay();
                this.updateLifeBar();
            }
        }
    }

    spawnEnemy() {
        const spriteSize = this.FRAME_SIZE * this.SPRITE_SCALE;

        let spawnX = 0;
        let spawnY = 0;
        let placed = false;

        const maxAttempts = 50;

        for (let i = 0; i < maxAttempts && !placed; i++) {
            spawnX = Math.random() * (this.SCREEN_WIDTH - spriteSize);
            spawnY = Math.random() * (this.SCREEN_HEIGHT - spriteSize - 40) + 40;

            const feetRect = this.getPlayerCollisionRect(spawnX, spawnY);

            if (this.checkTileCollisionRect(feetRect)) continue;
            if (this.checkObjectCollisionRect(feetRect)) continue;

            placed = true;
        }

        if (!placed) {
            spawnX = this.SCREEN_WIDTH / 2 - spriteSize / 2;
            spawnY = 80;
        }

        const enemy = this.add.sprite(spawnX, spawnY, "slime");
        enemy.setScale(this.SPRITE_SCALE);
        enemy.setOrigin(0, 0);
        enemy.setDepth(10);

        enemy.life =
            this.INITIAL_SLIME_LIFE +
            (this.currentRoom - 1) * this.SLIME_STAT_SCALING.life;
        enemy.attack =
            this.INITIAL_SLIME_ATTACK +
            (this.currentRoom - 1) * this.SLIME_STAT_SCALING.attack;
        enemy.defense =
            this.INITIAL_SLIME_DEFENSE +
            (this.currentRoom - 1) * this.SLIME_STAT_SCALING.defense;

        enemy.play("slime_idle");

        this.enemies.push(enemy);
        this.updateEnemyStatsDisplay(enemy);
    }

    updateEnemyAI(enemy) {
        if (!enemy || !enemy.active) return;

        const dx = this.player.x - enemy.x;
        const dy = this.player.y - enemy.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance <= this.ENEMY_BATTLE_DISTANCE) {
            this.startBattle(enemy);
            return;
        }

        const speed = this.ENEMY_SPEED;

        if (dx !== 0) {
            const stepX = dx > 0 ? speed : -speed;
            const newX = enemy.x + stepX;
            const rect = this.getPlayerCollisionRect(newX, enemy.y);

            if (
                rect.x >= 0 &&
                rect.x + rect.width <= this.SCREEN_WIDTH &&
                !this.checkTileCollisionRect(rect) &&
                !this.checkObjectCollisionRect(rect)
            ) {
                enemy.x = newX;
            }
        }

        if (dy !== 0) {
            const stepY = dy > 0 ? speed : -speed;
            const newY = enemy.y + stepY;
            const rect = this.getPlayerCollisionRect(enemy.x, newY);

            if (
                rect.y >= 0 &&
                rect.y + rect.height <= this.SCREEN_HEIGHT &&
                !this.checkTileCollisionRect(rect) &&
                !this.checkObjectCollisionRect(rect)
            ) {
                enemy.y = newY;
            }
        }
    }

    startBattle(enemy) {
        if (this.inBattle) return;

        this.inBattle = true;
        this.currentEnemy = enemy;
        this.battleTurn = "enemy";

        this.updateEnemyStatsDisplay(enemy);

        if (this.player) {
            this.player.play("player_idle_anim", true);
        }

        this.doEnemyAttack();
    }

    calculateDamage(attackerAttack, defenderDefense) {
        const raw = attackerAttack - defenderDefense;
        return raw <= 0 ? 1 : raw;
    }

    endBattle() {
        this.inBattle = false;
        this.currentEnemy = null;
        this.battleTurn = "player";
        this.updateEnemyStatsDisplay(null);

        if (this.player) {
            this.player.play("player_idle_anim", true);
        }
    }

    getAttackDirectionToEnemy() {
        if (!this.currentEnemy || !this.player) {
            return "down";
        }

        const dx = this.currentEnemy.x - this.player.x;
        const dy = this.currentEnemy.y - this.player.y;

        if (Math.abs(dx) >= Math.abs(dy)) {
            return dx >= 0 ? "right" : "left";
        } else {
            return dy >= 0 ? "down" : "up";
        }
    }

    doPlayerAttack() {
        if (!this.inBattle || !this.currentEnemy || !this.currentEnemy.active) {
            this.endBattle();
            return;
        }

        const dir = this.getAttackDirectionToEnemy();

        let animKey = "player_attack_down";
        if (dir === "left") animKey = "player_attack_left";
        else if (dir === "right") animKey = "player_attack_right";
        else if (dir === "up") animKey = "player_attack_up";

        // Play swoosh on player attack
        this.sound.play("swoosh", { volume: 1 });

        this.player.play(animKey, true);

        this.player.once("animationcomplete", () => {
            if (!this.inBattle || !this.currentEnemy || !this.currentEnemy.active) {
                this.endBattle();
                return;
            }

            const dmg = this.calculateDamage(this.playerAttack, this.currentEnemy.defense);
            this.currentEnemy.life -= dmg;
            if (this.currentEnemy.life < 0) this.currentEnemy.life = 0;

            this.updateEnemyStatsDisplay(this.currentEnemy);

            if (this.currentEnemy.life <= 0) {
                this.currentEnemy.destroy();
                this.enemies = this.enemies.filter(e => e !== this.currentEnemy);
                this.endBattle();
                return;
            }

            this.battleTurn = "enemy";
            this.doEnemyAttack();
        });
    }

    doEnemyAttack() {
        if (!this.inBattle || !this.currentEnemy || !this.currentEnemy.active) {
            this.endBattle();
            return;
        }

        if (this.player) {
            const dx = this.currentEnemy.x - this.player.x;
            const dy = this.currentEnemy.y - this.player.y;

            this.player.setTexture("player_walk");

            let frameIndex = 0;

            if (Math.abs(dx) >= Math.abs(dy)) {
                frameIndex = dx >= 0 ? 12 : 6;
            } else {
                frameIndex = dy >= 0 ? 0 : 18;
            }

            this.player.anims.stop();
            this.player.setFrame(frameIndex);
        }

        // Play swoosh on slime attack
        this.sound.play("swoosh", { volume: 1 });

        this.currentEnemy.play("slime_attack_anim", true);

        this.currentEnemy.once("animationcomplete-slime_attack_anim", () => {
            if (!this.inBattle) {
                return;
            }

            const dmg = this.calculateDamage(this.currentEnemy.attack, this.playerDefense);
            this.playerLife -= dmg;
            if (this.playerLife < 0) this.playerLife = 0;

            this.updateStatsDisplay();
            this.updateLifeBar();

            if (this.playerLife <= 0) {
                this.startDeathAnimation();
                return;
            }

            if (this.currentEnemy && this.currentEnemy.active) {
                this.currentEnemy.play("slime_idle", true);
            }
            if (this.player) {
                this.player.play("player_idle_anim", true);
            }

            this.battleTurn = "player";
            this.doPlayerAttack();
        });
    }

    startDeathAnimation() {
        if (this.playingDeathAnimation || this.gameOver) {
            return;
        }

        this.playingDeathAnimation = true;
        this.inBattle = false;

        if (this.currentEnemy && this.currentEnemy.active) {
            this.currentEnemy.play("slime_idle", true);
        }

        if (this.player) {
            this.player.play("player_death_down", true);
            this.player.once("animationcomplete-player_death_down", () => {
                this.showGameOver();
            });
        } else {
            this.showGameOver();
        }
    }

    showGameOver() {
        this.gameOver = true;
        this.playingDeathAnimation = false;

        const centerX = this.SCREEN_WIDTH / 2;
        const centerY = this.SCREEN_HEIGHT / 2;

        this.gameOverText = this.add.text(centerX, centerY - 30, "Game Over", {
            fontSize: "48px",
            fill: "#ff0000",
            fontFamily: "Arial"
        }).setOrigin(0.5).setDepth(1000);

        this.restartText = this.add.text(centerX, centerY + 20, "Press SPACE to restart", {
            fontSize: "24px",
            fill: "#ffffff",
            fontFamily: "Arial"
        }).setOrigin(0.5).setDepth(1000);
    }

    showWinScreen() {
        this.gameOver = true;
        this.playingDeathAnimation = false;
        this.inBattle = false;

        if (this.player) {
            this.player.setVisible(false);
        }

        const centerX = this.SCREEN_WIDTH / 2;
        const centerY = this.SCREEN_HEIGHT / 2;

        this.gameOverText = this.add.text(centerX, centerY - 40, "Game Complete", {
            fontSize: "48px",
            fill: "#00ff00",
            fontFamily: "Arial"
        }).setOrigin(0.5).setDepth(1000);

        const message = "You found the relic and escaped the cursed dungeon.";

        this.restartText = this.add.text(centerX, centerY + 10, message, {
            fontSize: "20px",
            fill: "#ffffff",
            fontFamily: "Arial",
            align: "center",
            wordWrap: { width: 600 }
        }).setOrigin(0.5).setDepth(1000);

        this.winRestartHint = this.add.text(
            centerX,
            centerY + 60,
            "Press SPACE to play again",
            {
                fontSize: "22px",
                fill: "#ffffff",
                fontFamily: "Arial"
            }
        ).setOrigin(0.5).setDepth(1000);
    }

    restartGame() {
        this.gameOver = false;
        this.playingDeathAnimation = false;
        this.inBattle = false;
        this.currentEnemy = null;
        this.battleTurn = "player";

        this.currentRoom = 1;
        this.playerLife = this.INITIAL_PLAYER_LIFE;
        this.playerAttack = this.INITIAL_PLAYER_ATTACK;
        this.playerDefense = this.INITIAL_PLAYER_DEFENSE;

        if (this.player) {
            this.player.clearTint();
            this.player.x = 318;
            this.player.y = 416;
            this.player.setTexture("player_idle");
            this.player.play("player_idle_anim", true);
            this.player.setVisible(true);
        }

        if (this.enemies && this.enemies.length > 0) {
            for (let enemy of this.enemies) {
                if (enemy && enemy.active) {
                    enemy.destroy();
                }
            }
        }
        this.enemies = [];
        this.enemySpawnTimer = 0;
        this.firstEnemySpawned = false;

        for (let obj of this.randomObjects) {
            if (obj && obj.active) {
                obj.destroy();
            }
        }
        this.randomObjects = [];

        for (let obj of this.specialObjectsPlaced) {
            if (obj && obj.active) {
                obj.destroy();
            }
        }
        this.specialObjectsPlaced = [];

        if (this.gameOverText) {
            this.gameOverText.destroy();
            this.gameOverText = null;
        }
        if (this.restartText) {
            this.restartText.destroy();
            this.restartText = null;
        }
        if (this.winRestartHint) {
            this.winRestartHint.destroy();
            this.winRestartHint = null;
        }

        this.roomText.setText(`Room: ${this.currentRoom}`);
        this.updateStatsDisplay();
        this.updateLifeBar();

        this.createSpecialObjects();
        this.createRandomObjects();

        this.doorRect = this.findDoorRect();
    }

    clearEnemies() {
        if (this.enemies && this.enemies.length > 0) {
            for (let enemy of this.enemies) {
                if (enemy && enemy.active) {
                    enemy.destroy();
                }
            }
        }
        this.enemies = [];
        this.updateEnemyStatsDisplay(null);
        this.inBattle = false;
        this.currentEnemy = null;
        this.battleTurn = "player";
        this.enemySpawnTimer = 0;
        this.firstEnemySpawned = false;
    }

    transitionToNextRoom() {
        this.currentRoom++;

        if (this.currentRoom >= 50) {
            this.clearEnemies();

            for (let obj of this.randomObjects) {
                if (obj && obj.active) {
                    obj.destroy();
                }
            }
            this.randomObjects = [];

            for (let obj of this.specialObjectsPlaced) {
                if (obj && obj.active) {
                    obj.destroy();
                }
            }
            this.specialObjectsPlaced = [];

            this.roomText.setText(`Room: ${this.currentRoom}`);

            this.showWinScreen();
            return;
        }

        const preservedLife = this.playerLife;
        const preservedAttack = this.playerAttack;
        const preservedDefense = this.playerDefense;

        this.clearEnemies();

        for (let obj of this.randomObjects) {
            if (obj && obj.active) {
                obj.destroy();
            }
        }
        this.randomObjects = [];

        for (let obj of this.specialObjectsPlaced) {
            if (obj && obj.active) {
                obj.destroy();
            }
        }
        this.specialObjectsPlaced = [];

        this.player.x = 318;
        this.player.y = 416;
        this.player.play("player_idle_anim");

        this.playerLife = preservedLife;
        this.playerAttack = preservedAttack;
        this.playerDefense = preservedDefense;

        this.roomText.setText(`Room: ${this.currentRoom}`);
        this.updateStatsDisplay();
        this.updateLifeBar();

        this.createSpecialObjects();
        this.createRandomObjects();

        this.doorRect = this.findDoorRect();
    }

    update(time, delta) {
        if (!this.player) return;

        if (this.gameOver) {
            if (this.spaceKey && this.spaceKey.isDown) {
                this.restartGame();
            }
            return;
        }

        if (this.playingDeathAnimation) {
            return;
        }

        if (this.inBattle) {
            return;
        }

        const currentX = this.player.x;
        const currentY = this.player.y;
        let moved = false;

        // Key states
        const leftPressed = this.cursors.left.isDown || this.wasdKeys.A.isDown;
        const rightPressed = this.cursors.right.isDown || this.wasdKeys.D.isDown;
        const upPressed = this.cursors.up.isDown || this.wasdKeys.W.isDown;
        const downPressed = this.cursors.down.isDown || this.wasdKeys.S.isDown;

        // Compute intended movement on each axis (no conflicting pairs on same axis)
        let moveX = 0;
        let moveY = 0;

        if (leftPressed !== rightPressed) {
            moveX = leftPressed ? -this.PLAYER_SPEED : this.PLAYER_SPEED;
        }

        if (upPressed !== downPressed) {
            moveY = upPressed ? -this.PLAYER_SPEED : this.PLAYER_SPEED;
        }

        // Remove diagonal movement and resolve axis using lastDirection
        if (moveX !== 0 && moveY !== 0) {
            if (this.lastDirection === "up" || this.lastDirection === "down") {
                // Last key pressed was vertical, so keep vertical and drop horizontal
                moveX = 0;
            } else if (this.lastDirection === "left" || this.lastDirection === "right") {
                // Last key pressed was horizontal, so keep horizontal and drop vertical
                moveY = 0;
            } else {
                // Fallback, prefer vertical
                moveX = 0;
            }
        }

        // Apply movement based on resolved axis
        if (moveY !== 0) {
            const newY = currentY + moveY;
            const rectY = this.getPlayerCollisionRect(currentX, newY);

            if (
                rectY.y >= 0 &&
                rectY.y + rectY.height <= this.SCREEN_HEIGHT &&
                !this.checkTileCollisionRect(rectY) &&
                !this.checkObjectCollisionRect(rectY)
            ) {
                this.player.y = newY;
                moved = true;

                if (moveY < 0) {
                    this.player.play("player_walk_up", true);
                    this.lastDirection = "up";
                } else {
                    this.player.play("player_walk_down", true);
                    this.lastDirection = "down";
                }
            }
        } else if (moveX !== 0) {
            const newX = currentX + moveX;
            const rectX = this.getPlayerCollisionRect(newX, currentY);

            if (
                rectX.x >= 0 &&
                rectX.x + rectX.width <= this.SCREEN_WIDTH &&
                !this.checkTileCollisionRect(rectX) &&
                !this.checkObjectCollisionRect(rectX)
            ) {
                this.player.x = newX;
                moved = true;

                if (moveX < 0) {
                    this.player.play("player_walk_left", true);
                    this.lastDirection = "left";
                } else {
                    this.player.play("player_walk_right", true);
                    this.lastDirection = "right";
                }
            }
        }

        if (moved && !this.playingDeathAnimation && !this.gameOver && this.playerLife > 0) {
            this.moveStepCounter += 1;

            if (this.moveStepCounter >= this.STEPS_PER_LIFE) {
                this.moveStepCounter = 0;

                this.playerLife -= 1;
                if (this.playerLife < 0) {
                    this.playerLife = 0;
                }

                this.updateStatsDisplay();
                this.updateLifeBar();

                if (this.playerLife <= 0) {
                    this.startDeathAnimation();
                    return;
                }
            }
        }

        if (this.isPlayerTouchingDoor()) {
            this.transitionToNextRoom();
            return;
        }

        const playerFeetRect = this.getPlayerCollisionRect(this.player.x, this.player.y);
        this.checkSpecialObjectCollection(playerFeetRect);

        if (!moved) {
            this.player.play("player_idle_anim", true);
        }

        if (delta === undefined) {
            delta = 16;
        }

        if (this.enemies.length === 0) {
            this.enemySpawnTimer += delta;
            const spawnDelay = this.firstEnemySpawned
                ? this.ENEMY_SPAWN_INTERVAL
                : this.FIRST_ENEMY_DELAY;

            if (this.enemySpawnTimer >= spawnDelay) {
                this.spawnEnemy();
                this.enemySpawnTimer = 0;
                this.firstEnemySpawned = true;
            }
        }

        for (let enemy of this.enemies) {
            if (enemy && enemy.active) {
                this.updateEnemyAI(enemy);
            }
        }
    }
}


// Main game configuration
const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 608,
    parent: "game-container",
    backgroundColor: "#1a1a1a",
    scene: [CutsceneScene, GameScene], // Start with cutscene, then game
    physics: {
        default: "arcade",
        arcade: {
            gravity: { y: 0 },
            debug: false
        }
    },
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    pixelArt: true,
    roundPixels: true
};

const game = new Phaser.Game(config);
