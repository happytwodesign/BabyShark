const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

const EMOJIS = ['🦔', '🐵', '🐶', '🐹', '🦊', '🦁', '🦄', '🦓', '🦒', '🦙'];

class Game {
    constructor() {
        this.sharkImages = [new Image(), new Image()];
        this.sharkImages[0].src = 'baby_shark.png';
        this.sharkImages[1].src = 'baby_shark2.png';

        this.bubbleImg = new Image();
        this.bubbleImg.src = 'bubble.png';

        this.jellyfishFrames = [];
        for (let i = 0; i < 4; i++) {
            let img = new Image();
            img.src = `jellyfish_frame_${i}.png`;
            this.jellyfishFrames.push(img);
        }

        this.backgroundImg = new Image();
        this.backgroundImg.src = 'background.png';
        this.groundImg = new Image();
        this.groundImg.src = 'ground.png';
        this.shieldImg = new Image();
        this.shieldImg.src = 'bubble.png';

        this.GRAVITY = 0.25;
        this.FLAP_POWER = -5;
        this.PIPE_GAP = 200;
        this.PIPE_FREQUENCY = 2000;
        this.LAST_PIPE = Date.now();
        this.LAST_FRAME = Date.now();
        this.INITIAL_PIPE_SPEED = 2;
        this.SPEED_INCREMENT = 0.001;
        this.backgroundSpeed = this.INITIAL_PIPE_SPEED;
        this.user = { name: '', emoji: '' };
        this.backgroundX1 = 0;
        this.backgroundX2 = canvas.width;
        this.groundX1 = 0;
        this.groundX2 = canvas.width;

        this.shark = new BabyShark(this.sharkImages, this.GRAVITY, this.FLAP_POWER);
        this.pipes = [];
        this.bubbles = [];
        this.shields = [];
        this.score = 0;
        this.running = false;
        this.gameOver = false;
        this.holdShark = true;

        for (let i = 0; i < 20; i++) {
            this.bubbles.push(new Bubble(Math.random() * canvas.width, Math.random() * canvas.height, this.bubbleImg));
        }

        this.init();
    }

    init() {
        this.resizeCanvas();
        window.addEventListener('resize', this.resizeCanvas.bind(this));
        this.loadUserInfo();
        this.setupEventListeners();
        this.gameLoop();
    }

    resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }

    getRandomEmoji() {
        return EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
    }

    saveUserInfo(name) {
        const emoji = this.getRandomEmoji();
        this.user = { name, emoji };
        localStorage.setItem('user', JSON.stringify(this.user));
    }

    loadUserInfo() {
        const userData = localStorage.getItem('user');
        if (userData) {
            this.user = JSON.parse(userData);
        } else {
            document.getElementById('usernameInputContainer').style.display = 'flex';
        }
    }

    saveScore(score) {
        let scores = JSON.parse(localStorage.getItem('scores')) || [];
        const existingUser = scores.find(entry => entry.name === this.user.name);
        if (existingUser) {
            existingUser.score = Math.max(existingUser.score, score);
        } else {
            scores.push({ name: this.user.name, emoji: this.user.emoji, score });
        }
        scores.sort((a, b) => b.score - a.score);
        scores = scores.slice(0, 5);
        localStorage.setItem('scores', JSON.stringify(scores));
    }

    loadLeaderboard() {
        const scores = JSON.parse(localStorage.getItem('scores')) || [];
        const leaderboardList = document.getElementById('leaderboardList');
        leaderboardList.innerHTML = '';
        scores.forEach((entry) => {
            const li = document.createElement('li');
            li.textContent = `${entry.emoji} ${entry.name}: ${entry.score}`;
            leaderboardList.appendChild(li);
        });
    }

    resetGame() {
        this.shark = new BabyShark(this.sharkImages, this.GRAVITY, this.FLAP_POWER);
        this.pipes = [];
        this.score = 0;
        this.running = true;
        this.gameOver = false;
        this.holdShark = true;
        this.backgroundSpeed = this.INITIAL_PIPE_SPEED;
        this.LAST_PIPE = Date.now();
        this.LAST_FRAME = Date.now();
        setTimeout(() => {
            this.holdShark = false;
        }, 1000);
    }

    setupEventListeners() {
        document.getElementById('submitUsername').addEventListener('click', () => {
            const usernameInput = document.getElementById('usernameInput').value;
            if (usernameInput) {
                this.saveUserInfo(usernameInput);
                document.getElementById('usernameInputContainer').style.display = 'none';
                this.resetGame();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && !this.holdShark) {
                this.shark.flap();
            }
        });

        canvas.addEventListener('click', () => {
            if (!this.holdShark) {
                this.shark.flap();
            }
        });

        document.getElementById('startButton').addEventListener('click', () => {
            this.resetGame();
            document.getElementById('startButton').style.display = 'none';
            document.getElementById('tapMessage').style.display = 'none';
        });
    }

    drawBackground() {
        let aspectRatio = this.backgroundImg.width / this.backgroundImg.height;
        let bgWidth = canvas.width;
        let bgHeight = canvas.width / aspectRatio;
        if (bgHeight < canvas.height) {
            bgHeight = canvas.height;
            bgWidth = canvas.height * aspectRatio;
        }

        ctx.drawImage(this.backgroundImg, this.backgroundX1, 0, bgWidth, bgHeight);
        ctx.drawImage(this.backgroundImg, this.backgroundX2, 0, bgWidth, bgHeight);

        if (this.backgroundX1 < 0) {
            ctx.drawImage(this.backgroundImg, this.backgroundX1 + bgWidth, 0, bgWidth, bgHeight);
        }
        if (this.backgroundX2 < 0) {
            ctx.drawImage(this.backgroundImg, this.backgroundX2 + bgWidth, 0, bgWidth, bgHeight);
        }
    }

    drawGround() {
        let aspectRatio = this.groundImg.width / this.groundImg.height;
        let groundHeight = canvas.height * 0.2;
        let groundWidth = groundHeight * aspectRatio;

        ctx.drawImage(this.groundImg, this.groundX1, canvas.height - groundHeight, groundWidth, groundHeight);
        ctx.drawImage(this.groundImg, this.groundX2, canvas.height - groundHeight, groundWidth, groundHeight);
    }

    gameLoop() {
        if (this.running) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            this.backgroundX1 -= this.backgroundSpeed * 0.5;
            this.backgroundX2 -= this.backgroundSpeed * 0.5;
            this.groundX1 -= this.backgroundSpeed;
            this.groundX2 -= this.backgroundSpeed;

            if (this.backgroundX1 <= -canvas.width) {
                this.backgroundX1 = canvas.width;
            }
            if (this.backgroundX2 <= -canvas.width) {
                this.backgroundX2 = canvas.width;
            }
            if (this.groundX1 <= -canvas.width) {
                this.groundX1 = canvas.width;
            }
            if (this.groundX2 <= -canvas.width) {
                this.groundX2 = canvas.width;
            }

            this.drawBackground();
            this.drawGround();

            if (!this.holdShark) {
                this.shark.update();
            }
            this.shark.draw();

            if (Date.now() - this.LAST_PIPE > this.PIPE_FREQUENCY) {
                this.pipes.push(new PipePair(this.jellyfishFrames, this.PIPE_GAP));
                this.LAST_PIPE = Date.now();
                if (Math.random() < 0.2) {
                    this.shields.push(new Shield(this.shieldImg));
                }
            }

            for (let shield of this.shields) {
                shield.update(this.backgroundSpeed);
                shield.draw();
                if (shield.collide(this.shark)) {
                    this.shark.shielded = true;
                    this.shields.splice(this.shields.indexOf(shield), 1);
                }
            }

            for (let pipePair of this.pipes) {
                pipePair.update(this.backgroundSpeed);
                pipePair.draw();

                if (pipePair.collide(this.shark)) {
                    if (this.shark.shielded) {
                        this.shark.shielded = false;
                        this.pipes.splice(this.pipes.indexOf(pipePair), 1);
                    } else {
                        this.gameOver = true;
                        this.running = false;
                        this.saveScore(this.score);
                        this.loadLeaderboard();
                    }
                }

                if (!pipePair.passed && pipePair.topPipe.x + pipePair.topPipe.width < this.shark.x) {
                    pipePair.passed = true;
                    this.score++;
                }
            }

            this.pipes = this.pipes.filter(pipePair => !pipePair.offScreen());

            for (let bubble of this.bubbles) {
                bubble.update();
                bubble.draw();
            }

            ctx.fillStyle = 'white';
            ctx.font = `${canvas.width / 50}px Arial`;
            ctx.fillText(`Score: ${this.score}`, 30, 50);

            if (this.gameOver) {
                ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.fillStyle = 'white';
                ctx.textAlign = 'center';
                ctx.font = `${canvas.width / 40}px Arial`;
                ctx.fillText('Game Over!', canvas.width / 2, canvas.height / 2 - 50);
                ctx.fillText(`Score: ${this.score}`, canvas.width / 2, canvas.height / 2);
                document.getElementById('startButton').style.display = 'block';
                document.getElementById('startButton').style.top = `${canvas.height / 2 + 20}px`;
                document.getElementById('tapMessage').style.display = 'block';
                document.getElementById('tapMessage').style.top = `${canvas.height / 2 + 60}px`;
                document.getElementById('leaderboard').style.display = 'block';
            } else {
                document.getElementById('startButton').style.display = 'none';
                document.getElementById('tapMessage').style.display = 'none';
                document.getElementById('leaderboard').style.display = 'none';
                this.backgroundSpeed += this.SPEED_INCREMENT;
            }
        }
        requestAnimationFrame(this.gameLoop.bind(this));
    }
}

class BabyShark {
    constructor(images, gravity, flapPower) {
        const sizeFactor = window.innerWidth <= 768 ? 0.2 : 0.1;
        this.images = images;
        this.gravity = gravity;
        this.flapPower = flapPower;
        this.frameIndex = 0;
        this.image = this.images[this.frameIndex];
        this.width = Math.min(canvas.width * sizeFactor, canvas.height * sizeFactor);
        this.height = this.width * 0.5;
        this.x = 100;
        this.y = canvas.height / 2;
        this.velocity = 0;
        this.lastFrameTime = Date.now();
        this.shielded = false;
    }

    update() {
        this.velocity += this.gravity;
        this.y += this.velocity;
        if (this.y < 0) this.y = 0;
        if (this.y + this.height > canvas.height) this.y = canvas.height - this.height;

        const now = Date.now();
        if (now - this.lastFrameTime > 200) {
            this.frameIndex = (this.frameIndex + 1) % this.images.length;
            this.image = this.images[this.frameIndex];
            this.lastFrameTime = now;
        }
    }

    flap() {
        this.velocity = this.flapPower;
    }

    draw() {
        ctx.drawImage(this.image, this.x, this.y, this.width, this.height);
    }
}

class Bubble {
    constructor(x, y, image) {
        this.image = image;
        this.scale = Math.random() * 0.5 + 0.5;
        this.width = 20 * this.scale;
        this.height = 20 * this.scale;
        this.x = x;
        this.y = y;
        this.speed = Math.random() * 2 + 1;
    }

    update() {
        this.y -= this.speed;
        if (this.y + this.height < 0) this.y = canvas.height + this.height;
    }

    draw() {
        ctx.drawImage(this.image, this.x, this.y, this.width, this.height);
    }
}

class Pipe {
    constructor(inverted, y, images, pipeGap) {
        this.images = images;
        this.frameIndex = 0;
        this.image = this.images[this.frameIndex];
        const sizeFactor = window.innerWidth <= 768 ? 0.2 : 0.1;
        this.width = Math.min(canvas.width * sizeFactor, canvas.height * sizeFactor) * (Math.random() * 0.2 + 0.9);
        this.height = this.width * (Math.random() * 0.4 + 1.8);
        this.x = canvas.width;
        this.y = inverted ? y - pipeGap / 2 - this.height : y + pipeGap / 2;
        this.inverted = inverted;
        this.verticalSpeed = (Math.random() - 0.5) * 2;
        this.lastFrameTime = Date.now();
    }

    update(backgroundSpeed) {
        this.x -= backgroundSpeed;
        this.y += this.verticalSpeed;

        if (this.inverted && this.y + this.height > canvas.height / 2) {
            this.y = canvas.height / 2 - this.height;
            this.verticalSpeed = -this.verticalSpeed;
        } else if (!this.inverted && this.y < canvas.height / 2) {
            this.y = canvas.height / 2;
            this.verticalSpeed = -this.verticalSpeed;
        }

        const now = Date.now();
        if (now - this.lastFrameTime > 200) {
            this.frameIndex = (this.frameIndex + 1) % this.images.length;
            this.image = this.images[this.frameIndex];
            this.lastFrameTime = now;
        }
    }

    draw() {
        ctx.drawImage(this.image, this.x, this.y, this.width, this.height);
    }

    offScreen() {
        return this.x + this.width < 0;
    }

    collide(shark) {
        return (
            this.x < shark.x + shark.width &&
            this.x + this.width > shark.x &&
            this.y < shark.y + shark.height &&
            this.y + this.height > shark.y
        );
    }
}

class Shield {
    constructor(image) {
        this.image = image;
        this.width = 50;
        this.height = 50;
        this.x = canvas.width;
        this.y = Math.random() * (canvas.height - 200) + 100;
    }

    update(speed) {
        this.x -= speed;
    }

    draw() {
        ctx.drawImage(this.image, this.x, this.y, this.width, this.height);
    }

    offScreen() {
        return this.x + this.width < 0;
    }

    collide(shark) {
        return (
            this.x < shark.x + shark.width &&
            this.x + this.width > shark.x &&
            this.y < shark.y + shark.height &&
            this.y + this.height > shark.y
        );
    }
}

class PipePair {
    constructor(images, pipeGap) {
        this.passed = false;
        const gapY = Math.random() * (canvas.height - pipeGap) + 100;
        this.topPipe = new Pipe(true, gapY, images, pipeGap);
        this.bottomPipe = new Pipe(false, gapY, images, pipeGap);
    }

    update(backgroundSpeed) {
        this.topPipe.update(backgroundSpeed);
        this.bottomPipe.update(backgroundSpeed);
    }

    draw() {
        this.topPipe.draw();
        this.bottomPipe.draw();
    }

    offScreen() {
        return this.topPipe.offScreen();
    }

    collide(shark) {
        return this.topPipe.collide(shark) || this.bottomPipe.collide(shark);
    }
}

new Game();
