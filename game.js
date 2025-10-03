// 游戏配置
const config = {
    canvasWidth: 600,
    canvasHeight: 600,
    gridSize: 20,
    initialSpeed: 150,  // 初始速度（毫秒/帧）
    minSpeed: 80,      // 最小速度（最快）- 提高最小速度限制，防止太快
    speedIncrease: 5,  // 每20分减少的毫秒数 - 减小速度增加幅度
    scoreThreshold: 20, // 每得20分加速一次
    fps: 60,
    foodCount: 5,      // 同时存在的食物数量
    obstacleCount: 10,  // 障碍物数量
    foodTypes: {
        normal: { points: 10, color: '#ff0000' },  // 红苹果10分
        super: { points: 20, color: '#ffff00' },   // 黄星星20分
        slow: { points: 5, color: '#00ffff' }      // 蓝雪花5分
    }
};

// 游戏状态
const gameState = {
    snake: [],
    direction: 'right',
    foods: [],
    obstacles: [],
    score: 0,
    gameOver: false,
    paused: false,
    boundaryMode: false, // false为有边界，true为无边界
    frameCount: 0,
    speed: config.initialSpeed // 当前速度
};

// 获取Canvas上下文
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const debugInfo = document.getElementById('debug-info');

// 碰撞检测
function isCollision(position) {
    // 检查是否与蛇身碰撞
    if (gameState.snake.some(segment => segment.x === position.x && segment.y === position.y)) {
        return true;
    }
    
    // 检查是否与障碍物碰撞
    if (gameState.obstacles.some(obstacle => obstacle.x === position.x && obstacle.y === position.y)) {
        return true;
    }
    
    return false;
}

// 游戏初始化
function initGame() {
    try {
        // 初始化蛇的位置
        gameState.snake = [
            { x: 5, y: 10 },
            { x: 4, y: 10 },
            { x: 3, y: 10 }
        ];
        
        // 生成食物和障碍物
        generateFood();
        generateObstacles();
        
        // 重置游戏状态
        gameState.direction = 'right';
        gameState.score = 0;
        gameState.gameOver = false;
        gameState.paused = false;
        gameState.speed = config.initialSpeed;
        gameState.frameCount = 0; // 重置帧计数器
        
        // 更新分数显示
        updateScore();
        
        // 开始游戏循环
        if (gameState.gameLoop) {
            clearInterval(gameState.gameLoop);
        }
        gameState.gameLoop = setInterval(gameStep, gameState.speed);
        
        debugInfo.textContent = '游戏初始化成功';
    } catch (error) {
        debugInfo.textContent = `初始化错误: ${error.message}`;
    }
}

// 生成食物
function generateFood() {
    try {
        // 确保始终保持5个食物
        while (gameState.foods.length < 5) {
            let newFood;
            do {
                newFood = {
                    x: Math.floor(Math.random() * (config.canvasWidth / config.gridSize)),
                    y: Math.floor(Math.random() * (config.canvasHeight / config.gridSize)),
                    type: Math.random() < 0.1 ? 'super' : (Math.random() < 0.2 ? 'slow' : 'normal')
                };
            } while (isCollision(newFood) || gameState.foods.some(food => 
                food.x === newFood.x && food.y === newFood.y));
            gameState.foods.push(newFood);
        }
    } catch (error) {
        debugInfo.textContent = `生成食物错误: ${error.message}`;
    }
}

// 生成障碍物
function generateObstacles() {
    try {
        gameState.obstacles = [];
        for (let i = 0; i < 10; i++) {
            let obstacle;
            do {
                obstacle = {
                    x: Math.floor(Math.random() * (config.canvasWidth / config.gridSize)),
                    y: Math.floor(Math.random() * (config.canvasHeight / config.gridSize))
                };
            } while (isCollision(obstacle));
            gameState.obstacles.push(obstacle);
        }
    } catch (error) {
        debugInfo.textContent = `生成障碍物错误: ${error.message}`;
    }
}

// 移动障碍物
function moveObstacles() {
    try {
        // 每1秒移动一次
        if (gameState.frameCount % (1 * config.fps) === 0) {
            gameState.obstacles.forEach(obstacle => {
                // 随机选择移动方向：上、下、左、右
                const directions = [
                    { dx: 0, dy: -1 }, // 上
                    { dx: 0, dy: 1 },  // 下
                    { dx: -1, dy: 0 }, // 左
                    { dx: 1, dy: 0 }   // 右
                ];
                const direction = directions[Math.floor(Math.random() * directions.length)];
                
                // 计算新位置
                const newX = obstacle.x + direction.dx;
                const newY = obstacle.y + direction.dy;
                
                // 检查新位置是否在边界内
                if (newX >= 0 && newX < config.canvasWidth / config.gridSize &&
                    newY >= 0 && newY < config.canvasHeight / config.gridSize) {
                    // 检查新位置是否与其他障碍物或蛇重叠
                    const tempPos = { x: newX, y: newY };
                    if (!isCollision(tempPos)) {
                        obstacle.x = newX;
                        obstacle.y = newY;
                    }
                }
            });
        }
    } catch (error) {
        debugInfo.textContent = `移动障碍物错误: ${error.message}`;
    }
}

// 游戏步进
function gameStep() {
    try {
        if (gameState.gameOver || gameState.paused) return;
        
        // 更新帧计数器
        gameState.frameCount++;
        
        // 移动蛇
        const head = { ...gameState.snake[0] };
        switch (gameState.direction) {
            case 'up': head.y--; break;
            case 'down': head.y++; break;
            case 'left': head.x--; break;
            case 'right': head.x++; break;
        }
        
        // 边界检查
        if (!gameState.boundaryMode) {
            if (head.x < 0 || head.x >= config.canvasWidth / config.gridSize ||
                head.y < 0 || head.y >= config.canvasHeight / config.gridSize) {
                endGame();
                return;
            }
        } else {
            head.x = (head.x + config.canvasWidth / config.gridSize) % (config.canvasWidth / config.gridSize);
            head.y = (head.y + config.canvasHeight / config.gridSize) % (config.canvasHeight / config.gridSize);
        }
        
        // 碰撞检查
        if (isCollision(head)) {
            endGame();
            return;
        }
        
        // 检查是否吃到食物
        const foodIndex = gameState.foods.findIndex(food => head.x === food.x && head.y === food.y);
        if (foodIndex !== -1) {
            const eatenFood = gameState.foods[foodIndex];
            const points = config.foodTypes[eatenFood.type].points;
            updateScore(points);
            // 移除被吃掉的食物并生成新的食物
            gameState.foods.splice(foodIndex, 1);
            generateFood();
            if (eatenFood.type === 'slow') {
                gameState.speed = config.initialSpeed * 1.5;
                setTimeout(() => {
                    gameState.speed = config.initialSpeed;
                    clearInterval(gameState.gameLoop);
                    gameState.gameLoop = setInterval(gameStep, gameState.speed);
                }, 3000);
            }
        } else {
            gameState.snake.pop();
        }
        
        gameState.snake.unshift(head);
        moveObstacles();
        draw();
    } catch (error) {
        debugInfo.textContent = `游戏步进错误: ${error.message}`;
    }
}

// 绘制游戏
function draw() {
    try {
        // 清空画布
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, config.canvasWidth, config.canvasHeight);
        
        // 绘制网格
        ctx.strokeStyle = '#333333';
        for (let i = 0; i <= config.canvasWidth; i += config.gridSize) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i, config.canvasHeight);
            ctx.stroke();
        }
        for (let i = 0; i <= config.canvasHeight; i += config.gridSize) {
            ctx.beginPath();
            ctx.moveTo(0, i);
            ctx.lineTo(config.canvasWidth, i);
            ctx.stroke();
        }
        
        // 绘制蛇
        ctx.fillStyle = '#00ff00';
        gameState.snake.forEach((segment, index) => {
            if (index === 0) {
                // 蛇头
                ctx.fillStyle = '#00ff00';
            } else {
                // 蛇身
                ctx.fillStyle = '#008000';
            }
            ctx.fillRect(
                segment.x * config.gridSize,
                segment.y * config.gridSize,
                config.gridSize - 2,
                config.gridSize - 2
            );
        });
        
        // 绘制所有食物
        gameState.foods.forEach(food => {
            const foodX = food.x * config.gridSize + config.gridSize / 2;
            const foodY = food.y * config.gridSize + config.gridSize / 2;
            const foodRadius = config.gridSize / 2 - 2;
            
            switch (food.type) {
                case 'normal':
                    // 绘制苹果
                    ctx.beginPath();
                    ctx.fillStyle = '#ff0000';
                    ctx.arc(foodX, foodY, foodRadius, 0, Math.PI * 2);
                    ctx.fill();
                    
                    // 绘制叶子
                    ctx.beginPath();
                    ctx.fillStyle = '#00ff00';
                    ctx.moveTo(foodX, foodY - foodRadius);
                    ctx.quadraticCurveTo(
                        foodX + foodRadius / 2,
                        foodY - foodRadius - foodRadius / 2,
                        foodX + foodRadius,
                        foodY - foodRadius
                    );
                    ctx.quadraticCurveTo(
                        foodX + foodRadius / 2,
                        foodY - foodRadius + foodRadius / 2,
                        foodX,
                        foodY - foodRadius
                    );
                    ctx.fill();
                    break;
                    
                case 'super':
                    // 绘制星星
                    ctx.beginPath();
                    ctx.fillStyle = '#ffff00';
                    const spikes = 5;
                    const outerRadius = foodRadius;
                    const innerRadius = foodRadius / 2;
                    
                    for (let i = 0; i < spikes * 2; i++) {
                        const radius = i % 2 === 0 ? outerRadius : innerRadius;
                        const angle = (i * Math.PI) / spikes - Math.PI / 2;
                        if (i === 0) {
                            ctx.moveTo(foodX + radius * Math.cos(angle), foodY + radius * Math.sin(angle));
                        } else {
                            ctx.lineTo(foodX + radius * Math.cos(angle), foodY + radius * Math.sin(angle));
                        }
                    }
                    ctx.closePath();
                    ctx.fill();
                    break;
                    
                case 'slow':
                    // 绘制雪花
                    ctx.beginPath();
                    ctx.fillStyle = '#00ffff';
                    ctx.moveTo(foodX - foodRadius, foodY);
                    ctx.lineTo(foodX + foodRadius, foodY);
                    ctx.moveTo(foodX, foodY - foodRadius);
                    ctx.lineTo(foodX, foodY + foodRadius);
                    ctx.moveTo(foodX - foodRadius * 0.7, foodY - foodRadius * 0.7);
                    ctx.lineTo(foodX + foodRadius * 0.7, foodY + foodRadius * 0.7);
                    ctx.moveTo(foodX - foodRadius * 0.7, foodY + foodRadius * 0.7);
                    ctx.lineTo(foodX + foodRadius * 0.7, foodY - foodRadius * 0.7);
                    ctx.strokeStyle = '#00ffff';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                    break;
            }
        });
        
        // 绘制障碍物（小山形状）
        ctx.fillStyle = '#808080';
        ctx.strokeStyle = '#666666';
        ctx.lineWidth = 2;
        
        gameState.obstacles.forEach(obstacle => {
            const x = obstacle.x * config.gridSize;
            const y = obstacle.y * config.gridSize;
            
            // 绘制山体
            ctx.beginPath();
            ctx.moveTo(x, y + config.gridSize);
            ctx.lineTo(x + config.gridSize / 2, y);
            ctx.lineTo(x + config.gridSize, y + config.gridSize);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            
            // 添加山的轮廓
            ctx.beginPath();
            ctx.moveTo(x + config.gridSize * 0.2, y + config.gridSize * 0.8);
            ctx.lineTo(x + config.gridSize * 0.4, y + config.gridSize * 0.4);
            ctx.lineTo(x + config.gridSize * 0.6, y + config.gridSize * 0.6);
            ctx.lineTo(x + config.gridSize * 0.8, y + config.gridSize * 0.3);
            ctx.strokeStyle = '#666666';
            ctx.stroke();
        });
    } catch (error) {
        debugInfo.textContent = `绘制错误: ${error.message}`;
    }
}

// 更新分数
function updateScore(points) {
    gameState.score += points;
    document.getElementById('score').textContent = `分数: ${gameState.score}`;
    
    // 检查是否需要加速
    if (gameState.score % config.scoreThreshold === 0) {
        // 确保速度不会低于最小速度（最快）
        const newSpeed = Math.max(
            config.minSpeed,
            gameState.speed - config.speedIncrease
        );
        if (newSpeed !== gameState.speed) {
            gameState.speed = newSpeed;
            console.log(`速度提升！当前速度间隔：${gameState.speed}ms`);
        }
    }
}

// 修改游戏主循环
function gameLoop() {
    if (!gameState.gameOver && !gameState.paused) {
        gameStep();
    }
    draw();
    // 使用当前速度设置下一帧的延迟
    setTimeout(gameLoop, gameState.speed);
}

// 游戏结束
function endGame() {
    gameState.gameOver = true;
    document.getElementById('game-over').style.display = 'block';
    clearInterval(gameState.gameLoop);
}

// 重启游戏
function restartGame() {
    document.getElementById('game-over').style.display = 'none';
    initGame();
}

// 暂停/继续游戏
function togglePause() {
    gameState.paused = !gameState.paused;
}

// 切换边界模式
function toggleMode() {
    gameState.boundaryMode = !gameState.boundaryMode;
}

// 键盘控制
document.addEventListener('keydown', (event) => {
    try {
        if (gameState.gameOver) return;
        
        switch (event.key) {
            case 'ArrowUp':
                if (gameState.direction !== 'down') gameState.direction = 'up';
                break;
            case 'ArrowDown':
                if (gameState.direction !== 'up') gameState.direction = 'down';
                break;
            case 'ArrowLeft':
                if (gameState.direction !== 'right') gameState.direction = 'left';
                break;
            case 'ArrowRight':
                if (gameState.direction !== 'left') gameState.direction = 'right';
                break;
            case 'p':
            case 'P':
                togglePause();
                break;
            case 'm':
            case 'M':
                toggleMode();
                break;
        }
    } catch (error) {
        debugInfo.textContent = `键盘控制错误: ${error.message}`;
    }
});

// 将初始化游戏的代码移到window.onload中
// 添加方向按钮的点击事件处理
document.getElementById('up-btn').addEventListener('click', () => {
    if (!gameState.gameOver && gameState.direction !== 'down') {
        gameState.direction = 'up';
    }
});

document.getElementById('down-btn').addEventListener('click', () => {
    if (!gameState.gameOver && gameState.direction !== 'up') {
        gameState.direction = 'down';
    }
});

document.getElementById('left-btn').addEventListener('click', () => {
    if (!gameState.gameOver && gameState.direction !== 'right') {
        gameState.direction = 'left';
    }
});

document.getElementById('right-btn').addEventListener('click', () => {
    if (!gameState.gameOver && gameState.direction !== 'left') {
        gameState.direction = 'right';
    }
});

// 添加触摸事件支持
let touchStartX = 0;
let touchStartY = 0;

document.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
});

document.addEventListener('touchend', (e) => {
    if (gameState.gameOver) return;
    
    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;
    
    const deltaX = touchEndX - touchStartX;
    const deltaY = touchEndY - touchStartY;
    
    // 确定滑动方向
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
        // 水平滑动
        if (deltaX > 0 && gameState.direction !== 'left') {
            gameState.direction = 'right';
        } else if (deltaX < 0 && gameState.direction !== 'right') {
            gameState.direction = 'left';
        }
    } else {
        // 垂直滑动
        if (deltaY > 0 && gameState.direction !== 'up') {
            gameState.direction = 'down';
        } else if (deltaY < 0 && gameState.direction !== 'down') {
            gameState.direction = 'up';
        }
    }
});

window.onload = function() {
    try {
        // 初始化游戏
        initGame();
        debugInfo.textContent = '游戏加载完成';
    } catch (error) {
        debugInfo.textContent = `加载错误: ${error.message}`;
    }
};