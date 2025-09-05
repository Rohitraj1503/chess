// Chess Game Logic
class ChessGame {
    constructor() {
        this.board = this.initializeBoard();
        this.currentPlayer = 'white';
        this.selectedSquare = null;
        this.possibleMoves = [];
        this.moveHistory = [];
        this.capturedPieces = { white: [], black: [] };
        this.gameOver = false;
        this.winner = null;
        
        this.initializeEventListeners();
        this.renderBoard();
        this.updateUI();
    }

    initializeBoard() {
        const board = Array(8).fill(null).map(() => Array(8).fill(null));
        
        // Place pieces in starting positions
        const pieceOrder = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];
        
        // Black pieces (top)
        for (let col = 0; col < 8; col++) {
            board[0][col] = { type: pieceOrder[col], color: 'black' };
            board[1][col] = { type: 'pawn', color: 'black' };
        }
        
        // White pieces (bottom)
        for (let col = 0; col < 8; col++) {
            board[7][col] = { type: pieceOrder[col], color: 'white' };
            board[6][col] = { type: 'pawn', color: 'white' };
        }
        
        return board;
    }

    initializeEventListeners() {
        // Board click events
        document.getElementById('chessBoard').addEventListener('click', (e) => {
            if (this.gameOver) return;
            
            const square = e.target.closest('.square');
            if (!square) return;
            
            const row = parseInt(square.dataset.row);
            const col = parseInt(square.dataset.col);
            
            this.handleSquareClick(row, col);
        });

        // Control buttons
        document.getElementById('newGameBtn').addEventListener('click', () => this.newGame());
        document.getElementById('undoBtn').addEventListener('click', () => this.undoMove());
        document.getElementById('hintBtn').addEventListener('click', () => this.showHint());
        
        // Modal buttons
        document.getElementById('playAgainBtn').addEventListener('click', () => {
            this.closeModal();
            this.newGame();
        });
        document.getElementById('closeModalBtn').addEventListener('click', () => this.closeModal());
    }

    handleSquareClick(row, col) {
        const piece = this.board[row][col];
        
        // If clicking on a piece of the current player
        if (piece && piece.color === this.currentPlayer) {
            this.selectSquare(row, col);
        }
        // If a square is selected and clicking on a possible move
        else if (this.selectedSquare && this.isValidMove(this.selectedSquare.row, this.selectedSquare.col, row, col)) {
            this.makeMove(this.selectedSquare.row, this.selectedSquare.col, row, col);
        }
        // If clicking on an empty square or opponent piece, clear selection
        else {
            this.clearSelection();
        }
    }

    selectSquare(row, col) {
        this.clearSelection();
        this.selectedSquare = { row, col };
        this.possibleMoves = this.getPossibleMoves(row, col);
        this.highlightMoves();
        this.updateUI();
    }

    clearSelection() {
        this.selectedSquare = null;
        this.possibleMoves = [];
        this.clearHighlights();
        this.updateUI();
    }

    makeMove(fromRow, fromCol, toRow, toCol) {
        const piece = this.board[fromRow][fromCol];
        const capturedPiece = this.board[toRow][toCol];
        
        // Add captured piece to captured list
        if (capturedPiece) {
            this.capturedPieces[capturedPiece.color].push(capturedPiece);
        }
        
        // Move the piece
        this.board[toRow][toCol] = piece;
        this.board[fromRow][fromCol] = null;
        
        // Add to move history
        const moveNotation = this.getMoveNotation(fromRow, fromCol, toRow, toCol, capturedPiece);
        this.moveHistory.push({
            from: { row: fromRow, col: fromCol },
            to: { row: toRow, col: toCol },
            piece: piece,
            captured: capturedPiece,
            notation: moveNotation
        });
        
        // Check for special moves (castling, en passant, pawn promotion)
        this.handleSpecialMoves(fromRow, fromCol, toRow, toCol, piece);
        
        // Switch players
        this.currentPlayer = this.currentPlayer === 'white' ? 'black' : 'white';
        
        // Clear selection and highlights
        this.clearSelection();
        
        // Check for game over conditions
        this.checkGameOver();
        
        // Update UI
        this.renderBoard();
        this.highlightLastMove();
        this.updateUI();
        this.updateMoveHistory();
        this.updateCapturedPieces();
    }

    getPossibleMoves(row, col) {
        const piece = this.board[row][col];
        if (!piece) return [];
        
        const moves = [];
        
        switch (piece.type) {
            case 'pawn':
                moves.push(...this.getPawnMoves(row, col, piece.color));
                break;
            case 'rook':
                moves.push(...this.getRookMoves(row, col, piece.color));
                break;
            case 'knight':
                moves.push(...this.getKnightMoves(row, col, piece.color));
                break;
            case 'bishop':
                moves.push(...this.getBishopMoves(row, col, piece.color));
                break;
            case 'queen':
                moves.push(...this.getQueenMoves(row, col, piece.color));
                break;
            case 'king':
                moves.push(...this.getKingMoves(row, col, piece.color));
                break;
        }
        
        // Filter out moves that would put the king in check
        return moves.filter(move => !this.wouldBeInCheck(row, col, move.row, move.col));
    }

    getPawnMoves(row, col, color) {
        const moves = [];
        const direction = color === 'white' ? -1 : 1;
        const startRow = color === 'white' ? 6 : 1;
        
        // Forward move
        if (this.isValidSquare(row + direction, col) && !this.board[row + direction][col]) {
            moves.push({ row: row + direction, col: col });
            
            // Double move from starting position
            if (row === startRow && !this.board[row + 2 * direction][col]) {
                moves.push({ row: row + 2 * direction, col: col });
            }
        }
        
        // Diagonal captures
        for (const dCol of [-1, 1]) {
            const newRow = row + direction;
            const newCol = col + dCol;
            if (this.isValidSquare(newRow, newCol)) {
                const targetPiece = this.board[newRow][newCol];
                if (targetPiece && targetPiece.color !== color) {
                    moves.push({ row: newRow, col: newCol });
                }
            }
        }
        
        return moves;
    }

    getRookMoves(row, col, color) {
        const moves = [];
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        
        for (const [dRow, dCol] of directions) {
            for (let i = 1; i < 8; i++) {
                const newRow = row + dRow * i;
                const newCol = col + dCol * i;
                
                if (!this.isValidSquare(newRow, newCol)) break;
                
                const targetPiece = this.board[newRow][newCol];
                if (!targetPiece) {
                    moves.push({ row: newRow, col: newCol });
                } else {
                    if (targetPiece.color !== color) {
                        moves.push({ row: newRow, col: newCol });
                    }
                    break;
                }
            }
        }
        
        return moves;
    }

    getKnightMoves(row, col, color) {
        const moves = [];
        const knightMoves = [
            [-2, -1], [-2, 1], [-1, -2], [-1, 2],
            [1, -2], [1, 2], [2, -1], [2, 1]
        ];
        
        for (const [dRow, dCol] of knightMoves) {
            const newRow = row + dRow;
            const newCol = col + dCol;
            
            if (this.isValidSquare(newRow, newCol)) {
                const targetPiece = this.board[newRow][newCol];
                if (!targetPiece || targetPiece.color !== color) {
                    moves.push({ row: newRow, col: newCol });
                }
            }
        }
        
        return moves;
    }

    getBishopMoves(row, col, color) {
        const moves = [];
        const directions = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
        
        for (const [dRow, dCol] of directions) {
            for (let i = 1; i < 8; i++) {
                const newRow = row + dRow * i;
                const newCol = col + dCol * i;
                
                if (!this.isValidSquare(newRow, newCol)) break;
                
                const targetPiece = this.board[newRow][newCol];
                if (!targetPiece) {
                    moves.push({ row: newRow, col: newCol });
                } else {
                    if (targetPiece.color !== color) {
                        moves.push({ row: newRow, col: newCol });
                    }
                    break;
                }
            }
        }
        
        return moves;
    }

    getQueenMoves(row, col, color) {
        return [...this.getRookMoves(row, col, color), ...this.getBishopMoves(row, col, color)];
    }

    getKingMoves(row, col, color) {
        const moves = [];
        const directions = [
            [-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]
        ];
        
        for (const [dRow, dCol] of directions) {
            const newRow = row + dRow;
            const newCol = col + dCol;
            
            if (this.isValidSquare(newRow, newCol)) {
                const targetPiece = this.board[newRow][newCol];
                if (!targetPiece || targetPiece.color !== color) {
                    moves.push({ row: newRow, col: newCol });
                }
            }
        }
        
        return moves;
    }

    isValidSquare(row, col) {
        return row >= 0 && row < 8 && col >= 0 && col < 8;
    }

    isValidMove(fromRow, fromCol, toRow, toCol) {
        if (!this.isValidSquare(toRow, toCol)) return false;
        
        const piece = this.board[fromRow][fromCol];
        if (!piece) return false;
        
        // Check if it's the current player's piece
        if (piece.color !== this.currentPlayer) return false;
        
        // Check if the move is in possible moves
        return this.possibleMoves.some(move => move.row === toRow && move.col === toCol);
    }

    // Get all possible moves for a piece without filtering for check
    getRawPossibleMoves(row, col) {
        const piece = this.board[row][col];
        if (!piece) return [];
        
        const moves = [];
        
        switch (piece.type) {
            case 'pawn':
                moves.push(...this.getPawnMoves(row, col, piece.color));
                break;
            case 'rook':
                moves.push(...this.getRookMoves(row, col, piece.color));
                break;
            case 'knight':
                moves.push(...this.getKnightMoves(row, col, piece.color));
                break;
            case 'bishop':
                moves.push(...this.getBishopMoves(row, col, piece.color));
                break;
            case 'queen':
                moves.push(...this.getQueenMoves(row, col, piece.color));
                break;
            case 'king':
                moves.push(...this.getKingMoves(row, col, piece.color));
                break;
        }
        
        return moves;
    }

    // Check if a move would put the king in check
    wouldBeInCheck(fromRow, fromCol, toRow, toCol) {
        // Store original state
        const originalPiece = this.board[toRow][toCol];
        const movingPiece = this.board[fromRow][fromCol];
        
        // Make the move temporarily
        this.board[toRow][toCol] = movingPiece;
        this.board[fromRow][fromCol] = null;
        
        // Check if king is in check
        const kingPosition = this.findKing(movingPiece.color);
        const inCheck = this.isKingInCheck(kingPosition.row, kingPosition.col, movingPiece.color);
        
        // Restore original state
        this.board[fromRow][fromCol] = movingPiece;
        this.board[toRow][toCol] = originalPiece;
        
        return inCheck;
    }

    findKing(color) {
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.board[row][col];
                if (piece && piece.type === 'king' && piece.color === color) {
                    return { row, col };
                }
            }
        }
        return null;
    }

    isKingInCheck(kingRow, kingCol, kingColor) {
        // Check if any opponent piece can attack the king
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.board[row][col];
                if (piece && piece.color !== kingColor) {
                    const moves = this.getRawPossibleMoves(row, col);
                    if (moves.some(move => move.row === kingRow && move.col === kingCol)) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    highlightMoves() {
        // Highlight selected square
        if (this.selectedSquare) {
            const square = document.querySelector(`[data-row="${this.selectedSquare.row}"][data-col="${this.selectedSquare.col}"]`);
            if (square) square.classList.add('selected');
        }
        
        // Highlight possible moves
        this.possibleMoves.forEach(move => {
            const square = document.querySelector(`[data-row="${move.row}"][data-col="${move.col}"]`);
            if (square) {
                const targetPiece = this.board[move.row][move.col];
                if (targetPiece) {
                    square.classList.add('possible-capture');
                } else {
                    square.classList.add('possible-move');
                }
            }
        });
    }

    clearHighlights() {
        document.querySelectorAll('.square').forEach(square => {
            square.classList.remove('selected', 'possible-move', 'possible-capture', 'last-move');
        });
    }

    highlightLastMove() {
        if (this.moveHistory.length > 0) {
            const lastMove = this.moveHistory[this.moveHistory.length - 1];
            const fromSquare = document.querySelector(`[data-row="${lastMove.from.row}"][data-col="${lastMove.from.col}"]`);
            const toSquare = document.querySelector(`[data-row="${lastMove.to.row}"][data-col="${lastMove.to.col}"]`);
            
            if (fromSquare) fromSquare.classList.add('last-move');
            if (toSquare) toSquare.classList.add('last-move');
        }
    }

    handleSpecialMoves(fromRow, fromCol, toRow, toCol, piece) {
        // Pawn promotion (simplified - just promote to queen)
        if (piece.type === 'pawn' && (toRow === 0 || toRow === 7)) {
            this.board[toRow][toCol] = { type: 'queen', color: piece.color };
        }
    }

    checkGameOver() {
        const hasValidMoves = this.hasValidMoves();
        const kingPosition = this.findKing(this.currentPlayer);
        const inCheck = this.isKingInCheck(kingPosition.row, kingPosition.col, this.currentPlayer);
        
        if (!hasValidMoves) {
            this.gameOver = true;
            if (inCheck) {
                // Checkmate
                this.winner = this.currentPlayer === 'white' ? 'black' : 'white';
                this.gameStatus = 'checkmate';
            } else {
                // Stalemate
                this.winner = null;
                this.gameStatus = 'stalemate';
            }
            this.showGameOverModal();
        }
    }

    hasValidMoves() {
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.board[row][col];
                if (piece && piece.color === this.currentPlayer) {
                    const moves = this.getPossibleMoves(row, col);
                    if (moves.length > 0) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    getMoveNotation(fromRow, fromCol, toRow, toCol, capturedPiece) {
        const piece = this.board[toRow][toCol];
        const fromSquare = String.fromCharCode(97 + fromCol) + (8 - fromRow);
        const toSquare = String.fromCharCode(97 + toCol) + (8 - toRow);
        
        let notation = '';
        if (piece.type !== 'pawn') {
            notation += piece.type.charAt(0).toUpperCase();
        }
        if (capturedPiece) {
            notation += 'x';
        }
        notation += toSquare;
        
        return notation;
    }

    renderBoard() {
        const boardElement = document.getElementById('chessBoard');
        boardElement.innerHTML = '';
        
        // Check if current player's king is in check
        const kingPosition = this.findKing(this.currentPlayer);
        const inCheck = kingPosition && this.isKingInCheck(kingPosition.row, kingPosition.col, this.currentPlayer);
        
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const square = document.createElement('div');
                square.className = `square ${(row + col) % 2 === 0 ? 'light' : 'dark'}`;
                square.dataset.row = row;
                square.dataset.col = col;
                
                // Highlight king in check
                if (inCheck && kingPosition && row === kingPosition.row && col === kingPosition.col) {
                    square.classList.add('king-in-check');
                }
                
                const piece = this.board[row][col];
                if (piece) {
                    square.textContent = this.getPieceSymbol(piece);
                }
                
                boardElement.appendChild(square);
            }
        }
    }

    getPieceSymbol(piece) {
        const symbols = {
            white: {
                king: '♔',
                queen: '♕',
                rook: '♖',
                bishop: '♗',
                knight: '♘',
                pawn: '♙'
            },
            black: {
                king: '♚',
                queen: '♛',
                rook: '♜',
                bishop: '♝',
                knight: '♞',
                pawn: '♟'
            }
        };
        
        return symbols[piece.color][piece.type];
    }

    updateUI() {
        // Update current player
        const currentPlayerElement = document.getElementById('currentPlayer');
        currentPlayerElement.textContent = this.currentPlayer.charAt(0).toUpperCase() + this.currentPlayer.slice(1);
        currentPlayerElement.className = `player-name ${this.currentPlayer}`;
        
        // Update game status
        const gameStatusElement = document.getElementById('gameStatus');
        if (this.gameOver) {
            if (this.gameStatus === 'checkmate') {
                gameStatusElement.textContent = `Checkmate - ${this.winner} wins!`;
            } else if (this.gameStatus === 'stalemate') {
                gameStatusElement.textContent = 'Stalemate - Draw!';
            } else {
                gameStatusElement.textContent = 'Game Over';
            }
        } else {
            // Check if king is in check
            const kingPosition = this.findKing(this.currentPlayer);
            const inCheck = this.isKingInCheck(kingPosition.row, kingPosition.col, this.currentPlayer);
            
            if (inCheck) {
                gameStatusElement.textContent = `${this.currentPlayer.charAt(0).toUpperCase() + this.currentPlayer.slice(1)} is in check!`;
                gameStatusElement.style.color = '#ef4444';
            } else {
                gameStatusElement.textContent = 'Game in Progress';
                gameStatusElement.style.color = '#4a5568';
            }
        }
        
        // Update button states
        document.getElementById('undoBtn').disabled = this.moveHistory.length === 0;
        document.getElementById('hintBtn').disabled = this.gameOver;
    }

    updateMoveHistory() {
        const moveHistoryElement = document.getElementById('moveHistory');
        moveHistoryElement.innerHTML = '';
        
        this.moveHistory.forEach((move, index) => {
            const moveEntry = document.createElement('div');
            moveEntry.className = 'move-entry';
            moveEntry.textContent = `${index + 1}. ${move.notation}`;
            moveHistoryElement.appendChild(moveEntry);
        });
        
        // Scroll to bottom
        moveHistoryElement.scrollTop = moveHistoryElement.scrollHeight;
    }

    updateCapturedPieces() {
        const whiteCapturedElement = document.getElementById('whiteCaptured');
        const blackCapturedElement = document.getElementById('blackCaptured');
        
        whiteCapturedElement.innerHTML = '';
        blackCapturedElement.innerHTML = '';
        
        this.capturedPieces.white.forEach(piece => {
            const pieceElement = document.createElement('div');
            pieceElement.className = 'captured-piece';
            pieceElement.textContent = this.getPieceSymbol(piece);
            whiteCapturedElement.appendChild(pieceElement);
        });
        
        this.capturedPieces.black.forEach(piece => {
            const pieceElement = document.createElement('div');
            pieceElement.className = 'captured-piece';
            pieceElement.textContent = this.getPieceSymbol(piece);
            blackCapturedElement.appendChild(pieceElement);
        });
    }

    showHint() {
        if (this.gameOver) return;
        
        // Find a random valid move for the current player
        const validMoves = [];
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.board[row][col];
                if (piece && piece.color === this.currentPlayer) {
                    const moves = this.getPossibleMoves(row, col);
                    moves.forEach(move => {
                        validMoves.push({ from: { row, col }, to: move });
                    });
                }
            }
        }
        
        if (validMoves.length > 0) {
            const randomMove = validMoves[Math.floor(Math.random() * validMoves.length)];
            this.selectSquare(randomMove.from.row, randomMove.from.col);
            
            // Auto-clear selection after 3 seconds
            setTimeout(() => {
                this.clearSelection();
            }, 3000);
        }
    }

    undoMove() {
        if (this.moveHistory.length === 0) return;
        
        const lastMove = this.moveHistory.pop();
        
        // Restore the board state
        this.board[lastMove.from.row][lastMove.from.col] = lastMove.piece;
        this.board[lastMove.to.row][lastMove.to.col] = lastMove.captured;
        
        // Remove captured piece if it was captured
        if (lastMove.captured) {
            const capturedArray = this.capturedPieces[lastMove.captured.color];
            const index = capturedArray.findIndex(p => p.type === lastMove.captured.type);
            if (index > -1) {
                capturedArray.splice(index, 1);
            }
        }
        
        // Switch back to previous player
        this.currentPlayer = this.currentPlayer === 'white' ? 'black' : 'white';
        
        // Update UI
        this.renderBoard();
        this.updateUI();
        this.updateMoveHistory();
        this.updateCapturedPieces();
    }

    newGame() {
        this.board = this.initializeBoard();
        this.currentPlayer = 'white';
        this.selectedSquare = null;
        this.possibleMoves = [];
        this.moveHistory = [];
        this.capturedPieces = { white: [], black: [] };
        this.gameOver = false;
        this.winner = null;
        
        this.clearSelection();
        this.renderBoard();
        this.updateUI();
        this.updateMoveHistory();
        this.updateCapturedPieces();
    }

    showGameOverModal() {
        const modal = document.getElementById('gameOverModal');
        const title = document.getElementById('gameOverTitle');
        const message = document.getElementById('gameOverMessage');
        
        if (this.gameStatus === 'checkmate') {
            title.textContent = 'Checkmate!';
            message.textContent = `${this.winner.charAt(0).toUpperCase() + this.winner.slice(1)} wins by checkmate!`;
        } else if (this.gameStatus === 'stalemate') {
            title.textContent = 'Stalemate!';
            message.textContent = 'The game ends in a draw by stalemate.';
        } else {
            title.textContent = 'Game Over';
            message.textContent = 'The game has ended.';
        }
        
        modal.classList.add('show');
    }

    closeModal() {
        const modal = document.getElementById('gameOverModal');
        modal.classList.remove('show');
    }
}

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new ChessGame();
});
