import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ScrollView,
  Alert,
  TextInput,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SCREEN_WIDTH = Dimensions.get('window').width;

// Tỷ lệ thưởng theo số ô an toàn
const REWARD_MULTIPLIERS = {
  5: 1.2,
  8: 1.4,
  10: 1.6,
  15: 2.5,
  18: 5.0  // Max khi mở hết 18 ô an toàn
};

export default function DaoKimCuong({ navigation }) {
  const [money, setMoney] = useState(1000);
  const [betAmount, setBetAmount] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [grid, setGrid] = useState([]);
  const [revealedCells, setRevealedCells] = useState([]);
  const [gameOver, setGameOver] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [currentWin, setCurrentWin] = useState(0);
  const [currentMultiplier, setCurrentMultiplier] = useState(1.0);
  const [history, setHistory] = useState([]);
  const [showRules, setShowRules] = useState(false);

  const GRID_SIZE = 5;
  const BOMB_COUNT = 7;
  const scrollViewRef = useRef();

  useEffect(() => {
    (async () => {
      const u = await AsyncStorage.getItem('user');
      if (!u) return;
      const parsed = JSON.parse(u);
      setMoney(parsed.money || 1000);
      
      const hasSeenRules = await AsyncStorage.getItem('hasSeenDaoKimCuongRules');
      if (!hasSeenRules) {
        setShowRules(true);
        await AsyncStorage.setItem('hasSeenDaoKimCuongRules', 'true');
      }
    })();
  }, []);

  const saveMoney = async (newMoney) => {
    setMoney(newMoney);
    const u = await AsyncStorage.getItem('user');
    if (!u) return;
    const user = JSON.parse(u);
    user.money = newMoney;
    await AsyncStorage.setItem('user', JSON.stringify(user));
  };

  const initializeGrid = () => {
    const newGrid = [];
    
    // Tạo grid rỗng 5x5
    for (let i = 0; i < GRID_SIZE; i++) {
      const row = [];
      for (let j = 0; j < GRID_SIZE; j++) {
        row.push({
          id: `${i}-${j}`,
          isBomb: false,
          revealed: false,
          hasDiamond: false
        });
      }
      newGrid.push(row);
    }
    
    return newGrid;
  };

  const placeBombsAndDiamonds = (grid) => {
    let bombsPlaced = 0;
    const totalCells = GRID_SIZE * GRID_SIZE;
    const safeCells = totalCells - BOMB_COUNT;
    
    // Đặt bom
    while (bombsPlaced < BOMB_COUNT) {
      const row = Math.floor(Math.random() * GRID_SIZE);
      const col = Math.floor(Math.random() * GRID_SIZE);
      
      if (!grid[row][col].isBomb) {
        grid[row][col].isBomb = true;
        bombsPlaced++;
      }
    }
    
    // Đặt kim cương vào các ô an toàn (không phải bom)
    for (let i = 0; i < GRID_SIZE; i++) {
      for (let j = 0; j < GRID_SIZE; j++) {
        if (!grid[i][j].isBomb) {
          grid[i][j].hasDiamond = true;
        }
      }
    }
    
    return grid;
  };

  const getCurrentMultiplier = (safeCellsCount) => {
    const milestones = Object.keys(REWARD_MULTIPLIERS)
      .map(Number)
      .sort((a, b) => a - b)
      .filter(milestone => safeCellsCount >= milestone);
    
    return milestones.length > 0 
      ? REWARD_MULTIPLIERS[Math.max(...milestones)]
      : 1.0;
  };

  const calculateWinAmount = (safeCellsCount, betAmount) => {
    const multiplier = getCurrentMultiplier(safeCellsCount);
    return Math.floor(betAmount * multiplier);
  };

  const revealCell = async (row, col) => {
    if (gameOver || gameWon || grid[row][col].revealed) return;

    const newGrid = [...grid];
    const newRevealedCells = [...revealedCells];
    
    if (newRevealedCells.length === 0) {
      // Lần click đầu tiên - khởi tạo bom và kim cương
      const gridWithItems = placeBombsAndDiamonds(newGrid);
      setGrid(gridWithItems);
    }

    if (newGrid[row][col].isBomb) {
      // Đào trúng bom - KẾT THÚC GAME và MẤT HẾT
      newGrid[row][col].revealed = true;
      setGrid(newGrid);
      await endGame(false);
      return;
    }

    // Reveal ô hiện tại
    newGrid[row][col].revealed = true;
    newRevealedCells.push(`${row}-${col}`);

    setGrid(newGrid);
    setRevealedCells(newRevealedCells);

    // Tính toán tiền thưởng hiện tại
    const bet = parseInt(betAmount);
    const winAmount = calculateWinAmount(newRevealedCells.length, bet);
    const multiplier = getCurrentMultiplier(newRevealedCells.length);
    
    setCurrentWin(winAmount);
    setCurrentMultiplier(multiplier);

    // Kiểm tra thắng lớn (mở hết ô an toàn)
    checkWinCondition(newRevealedCells);
  };

  const checkWinCondition = (revealedCellsList) => {
    const totalSafeCells = GRID_SIZE * GRID_SIZE - BOMB_COUNT; // 25 - 7 = 18 ô an toàn
    
    if (revealedCellsList.length === totalSafeCells) {
      endGame(true);
    }
  };

  // Hàm dừng game sớm để nhận thưởng
  const cashOutEarly = async () => {
    if (!isPlaying || revealedCells.length === 0) return;
    
    const bet = parseInt(betAmount);
    const netWin = currentWin - bet;
    
    if (netWin > 0) {
      const newMoney = money + currentWin;
      await saveMoney(newMoney);
      
      Alert.alert(
        '💰 Kết Thúc:', 
        `Bạn nhận được ${currentWin} 💰\nTừ ${revealedCells.length} ô kim cương (x${currentMultiplier})\nLợi nhuận: +${netWin} 💰`
      );
    } else {
      Alert.alert(
        'Đào thêm ít nữa đi',
        `Số tiền thưởng ${currentWin}💰 chưa đủ hoàn lại tiền cược ${bet}💰\nHãy tiếp tục đào thêm!`
      );
      return;
    }

    const historyItem = {
      betAmount: bet,
      isWin: true,
      winAmount: currentWin,
      multiplier: currentMultiplier,
      safeCells: revealedCells.length,
      totalSafeCells: GRID_SIZE * GRID_SIZE - BOMB_COUNT,
      time: new Date().toLocaleTimeString(),
      earlyCashout: true
    };

    setHistory([historyItem, ...history]);
    setIsPlaying(false);
    setGameOver(false);
    setGameWon(false);

    setTimeout(() => {
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    }, 100);
  };

  const endGame = async (isWin) => {
    setIsPlaying(false);
    setGameOver(!isWin);
    setGameWon(isWin);

    const bet = parseInt(betAmount);
    let newMoney = money;

    if (isWin) {
      // Thắng lớn - nhận toàn bộ số tiền thưởng
      newMoney += currentWin;
      await saveMoney(newMoney);
      
      Alert.alert(
        '🎉 CHIẾN THẮNG HOÀN TOÀN!', 
        `Bạn đã đào tất cả ${revealedCells.length} kim cương!\nThắng ${currentWin} 💰\nTỷ lệ: x${currentMultiplier}`
      );
    } else {
      // Thua do bom nổ - MẤT HẾT TIỀN CƯỢC
      Alert.alert(
        '💥 BOM NỔ!', 
        `Bạn đã đào trúng bom!\nMất ${bet} 💰\nHãy thử lại nhé!`
      );
    }

    const historyItem = {
      betAmount: bet,
      isWin: isWin,
      winAmount: isWin ? currentWin : 0,
      multiplier: currentMultiplier,
      safeCells: revealedCells.length,
      totalSafeCells: GRID_SIZE * GRID_SIZE - BOMB_COUNT,
      time: new Date().toLocaleTimeString(),
      earlyCashout: false
    };

    setHistory([historyItem, ...history]);

    setTimeout(() => {
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    }, 100);
  };

  const startGame = () => {
    if (!betAmount) {
      Alert.alert('Cảnh báo', 'Vui lòng nhập số tiền cược!');
      return;
    }

    const bet = parseInt(betAmount);
    if (bet < 1) {
      Alert.alert('Lỗi', 'Số tiền cược tối thiểu là 1!');
      return;
    }

    if (money < bet) {
      Alert.alert('Cảnh báo', 'Không đủ tiền để cược!');
      return;
    }

    // Trừ tiền cược
    setMoney(money - bet);
    
    // Khởi tạo game
    const newGrid = initializeGrid();
    setGrid(newGrid);
    setRevealedCells([]);
    setGameOver(false);
    setGameWon(false);
    setCurrentWin(0);
    setCurrentMultiplier(1.0);
    setIsPlaying(true);
  };

  const resetGame = () => {
    setGrid([]);
    setRevealedCells([]);
    setGameOver(false);
    setGameWon(false);
    setCurrentWin(0);
    setCurrentMultiplier(1.0);
    setIsPlaying(false);
  };

  const quickSelectBet = (amount) => {
    setBetAmount(amount.toString());
  };

  const renderGrid = () => {
    if (!grid.length) return null;

    const cellSize = (SCREEN_WIDTH - 60) / GRID_SIZE;

    return grid.map((row, rowIndex) => (
      <View key={rowIndex} style={styles.gridRow}>
        {row.map((cell, colIndex) => (
          <TouchableOpacity
            key={cell.id}
            style={[
              styles.gridCell,
              {
                width: cellSize,
                height: cellSize,
                backgroundColor: cell.revealed ? 
                  (cell.isBomb ? '#e74c3c' : '#ecf0f1') : '#3498db'
              }
            ]}
            onPress={() => revealCell(rowIndex, colIndex)}
            disabled={!isPlaying || cell.revealed || gameOver || gameWon}
          >
            {cell.revealed && (
              <>
                {cell.isBomb ? (
                  <Text style={styles.bombText}>💣</Text>
                ) : cell.hasDiamond ? (
                  <Text style={styles.diamondText}>💎</Text>
                ) : null}
              </>
            )}
            {!cell.revealed && isPlaying && (
              <Text style={styles.hiddenCell}>⛏️</Text>
            )}
          </TouchableOpacity>
        ))}
      </View>
    ));
  };

  const renderRewardMeter = () => {
    const milestones = Object.keys(REWARD_MULTIPLIERS)
      .map(Number)
      .sort((a, b) => a - b);

    return (
      <View style={styles.rewardMeter}>
        <Text style={styles.rewardTitle}>THƯỞNG THEO SỐ KIM CƯƠNG:</Text>
        <View style={styles.milestoneContainer}>
          {milestones.map(milestone => (
            <View key={milestone} style={styles.milestone}>
              <Text style={[
                styles.milestoneText,
                revealedCells.length >= milestone && styles.milestoneAchieved
              ]}>
                {milestone} kim cương → x{REWARD_MULTIPLIERS[milestone]}
              </Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderQuickBetButtons = () => {
    const quickAmounts = [10, 50, 100, 500];
    return (
      <View style={styles.quickBetContainer}>
        <Text style={styles.quickBetTitle}>Chọn nhanh:</Text>
        <View style={styles.quickBetRow}>
          {quickAmounts.map(amount => (
            <TouchableOpacity
              key={amount}
              style={[
                styles.quickBetButton,
                betAmount === amount.toString() && styles.quickBetButtonActive
              ]}
              onPress={() => quickSelectBet(amount)}
              disabled={isPlaying}
            >
              <Text style={styles.quickBetText}>{amount}💰</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  };

  const getGameStatus = () => {
    if (gameOver) return '💥 BOM NỔ! MẤT HẾT';
    if (gameWon) return '🎉 CHIẾN THẮNG!';
    if (isPlaying) return `⛏️ Đang đào... (${revealedCells.length} kim cương)`;
    return 'Đặt cược và bắt đầu chơi!';
  };

  // Kiểm tra xem có thể dừng lại không (thưởng > tiền cược)
  const canCashOut = currentWin > parseInt(betAmount || 0);

  return (
    <View style={styles.container}>
      {/* Navbar */}
      <View style={styles.navbar}>
        <TouchableOpacity onPress={() => navigation.replace('Home')}>
          <Text style={styles.navButton}>🏠 Trang chủ</Text>
        </TouchableOpacity>
        <Text style={styles.navTitle}>Đào Kim Cương</Text>
      </View>

      {/* Tiền */}
      <Text style={styles.money}>💰 Niềm tin: {money}</Text>

      {/* Trạng thái game */}
      <View style={styles.statusContainer}>
        <Text style={[
          styles.statusText,
          gameOver && styles.loseText,
          gameWon && styles.winText
        ]}>
          {getGameStatus()}
        </Text>
        
        {isPlaying && revealedCells.length > 0 && (
          <View style={styles.currentReward}>
            <Text style={styles.rewardText}>
              Thưởng hiện tại: {currentWin} 💰 (x{currentMultiplier})
            </Text>
            {canCashOut && (
              <Text style={styles.profitText}>
                Lợi nhuận: +{currentWin - parseInt(betAmount)} 💰
              </Text>
            )}
          </View>
        )}
      </View>

      {/* Luật chơi */}
      {showRules && (
        <View style={styles.rulesContainer}>
          <View style={styles.rulesHeader}>
            <Text style={styles.rulesTitle}>📋 LUẬT CHƠI ĐÀO KIM CƯƠNG:</Text>
            <TouchableOpacity 
              style={styles.closeRulesButton}
              onPress={() => setShowRules(false)}
            >
              <Text style={styles.closeRulesText}>✕</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.rule}>• Bàn chơi 5x5 với 7 quả bom và 18 kim cương</Text>
          <Text style={styles.rule}>• Mỗi kim cương được đào sẽ tăng tỷ lệ thưởng</Text>
          <Text style={styles.rule}>• 5 kim cương → x1.2</Text>
          <Text style={styles.rule}>• 8 kim cương → x1.4</Text>
          <Text style={styles.rule}>• 10 kim cương → x1.6</Text>
          <Text style={styles.rule}>• 15 kim cương → x2.5</Text>
          <Text style={styles.rule}>• 18 kim cương → x5.0 (MAX)</Text>
          <Text style={styles.rule}>• Có thể DỪNG LẠI bất cứ lúc nào để nhận thưởng</Text>
          <Text style={[styles.rule, styles.importantRule]}>• Đào trúng bom: MẤT HẾT TIỀN CƯỢC</Text>
          <TouchableOpacity 
            style={styles.understandButton}
            onPress={() => setShowRules(false)}
          >
            <Text style={styles.understandText}>ĐÃ HIỂU!</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Thanh tỷ lệ thưởng */}
      {isPlaying && renderRewardMeter()}

      {/* Lưới game */}
      {isPlaying && (
        <View style={styles.gridContainer}>
          <Text style={styles.gridTitle}>
            Bàn chơi 5x5 - {revealedCells.length}/18 kim cương
          </Text>
          <View style={styles.grid}>
            {renderGrid()}
          </View>
        </View>
      )}

      {/* Nút dừng lại */}
      {isPlaying && revealedCells.length >= 5 && (
        <TouchableOpacity
          style={[
            styles.cashOutButton,
            canCashOut ? styles.cashOutButtonActive : styles.cashOutButtonDisabled
          ]}
          onPress={cashOutEarly}
          disabled={!canCashOut}
        >
          <Text style={styles.cashOutText}>
            {canCashOut ? `💰 DỪNG LẠI NHẬN ${currentWin} 💰` : '❌ CHƯA THỂ DỪNG'}
          </Text>
        </TouchableOpacity>
      )}

      {/* Nhập thông tin */}
      <View style={styles.inputSection}>
        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Tiền cược (💰)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={betAmount}
            onChangeText={setBetAmount}
            placeholder="Nhập tiền cược..."
            editable={!isPlaying}
          />
        </View>

        {renderQuickBetButtons()}

        <View style={styles.actionButtons}>
          <TouchableOpacity 
            style={[styles.actionButton, styles.resetButton]}
            onPress={resetGame}
            disabled={!isPlaying && !gameOver && !gameWon}
          >
            <Text style={styles.actionButtonText}>Chơi lại</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[
              styles.actionButton,
              styles.playButton,
              (!betAmount || isPlaying) && styles.playButtonDisabled
            ]}
            onPress={isPlaying ? null : startGame}
            disabled={!betAmount || isPlaying}
          >
            <Text style={styles.actionButtonText}>
              {isPlaying ? 'Đang chơi...' : `Bắt đầu (${betAmount || 0}💰)`}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Lịch sử */}
      <View style={styles.historySection}>
        <Text style={styles.historyTitle}>📜 LỊCH SỬ CHƠI</Text>
        <ScrollView 
          ref={scrollViewRef}
          style={styles.historyContainer}
          showsVerticalScrollIndicator={true}
        >
          {history.length === 0 ? (
            <Text style={styles.noHistory}>Chưa có lượt chơi nào</Text>
          ) : (
            history.map((h, idx) => (
              <View key={idx} style={styles.historyItem}>
                <Text style={styles.historyTime}>{h.time}</Text>
                <Text style={styles.historyBet}>
                  Cược: {h.betAmount}💰 | Kim cương: {h.safeCells}/{h.totalSafeCells}
                  {h.earlyCashout && ' ⏹️'}
                </Text>
                <Text style={styles.historyResult}>
                  Tỷ lệ: x{h.multiplier}
                </Text>
                <Text style={[
                  styles.historyWin,
                  h.isWin ? styles.winText : styles.loseText
                ]}>
                  {h.isWin 
                    ? `THẮNG: +${h.winAmount - h.betAmount}💰` 
                    : `THUA: -${h.betAmount}💰`
                  }
                  {h.earlyCashout && ' (DỪNG SỚM)'}
                </Text>
              </View>
            ))
          )}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#fff', 
    paddingTop: 40,
  },
  navbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderColor: '#ccc',
    marginBottom: 10,
  },
  navButton: { 
    fontSize: 16, 
    color: '#007bff', 
    fontWeight: 'bold',
    padding: 8,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
  },
  navTitle: { 
    fontSize: 22, 
    fontWeight: 'bold',
    color: '#2d3436'
  },
  money: { 
    fontSize: 24, 
    marginVertical: 10, 
    textAlign: 'center',
    fontWeight: 'bold',
    color: '#2c3e50'
  },

  statusContainer: {
    alignItems: 'center',
    marginVertical: 10,
    padding: 15,
    backgroundColor: '#f8f9fa',
    borderRadius: 15,
    marginHorizontal: 15,
  },
  statusText: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#2c3e50',
  },
  currentReward: {
    marginTop: 8,
    padding: 8,
    backgroundColor: '#27ae60',
    borderRadius: 10,
    alignItems: 'center',
  },
  rewardText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  profitText: {
    color: '#fff',
    fontSize: 12,
    marginTop: 2,
  },

  cashOutButton: {
    marginHorizontal: 15,
    marginVertical: 10,
    padding: 15,
    borderRadius: 15,
    alignItems: 'center',
    borderWidth: 3,
  },
  cashOutButtonActive: {
    backgroundColor: '#f39c12',
    borderColor: '#e67e22',
  },
  cashOutButtonDisabled: {
    backgroundColor: '#bdc3c7',
    borderColor: '#95a5a6',
  },
  cashOutText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },

  rewardMeter: {
    backgroundColor: '#fff8e1',
    padding: 12,
    marginHorizontal: 15,
    marginVertical: 10,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#ffd54f',
  },
  rewardTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#e65100',
    marginBottom: 8,
    textAlign: 'center',
  },
  milestoneContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  milestone: {
    marginVertical: 2,
  },
  milestoneText: {
    fontSize: 12,
    color: '#795548',
  },
  milestoneAchieved: {
    color: '#27ae60',
    fontWeight: 'bold',
  },

  rulesContainer: {
    backgroundColor: '#e8f4fd',
    padding: 15,
    borderRadius: 10,
    marginVertical: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#3498db',
    marginHorizontal: 15,
  },
  rulesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  rulesTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  closeRulesButton: {
    backgroundColor: '#e74c3c',
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeRulesText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  rule: {
    fontSize: 14,
    color: '#34495e',
    marginBottom: 4,
  },
  importantRule: {
    color: '#e74c3c',
    fontWeight: 'bold',
  },
  understandButton: {
    backgroundColor: '#27ae60',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 15,
    alignItems: 'center',
    marginTop: 10,
  },
  understandText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },

  gridContainer: {
    padding: 15,
    alignItems: 'center',
  },
  gridTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 10,
  },
  grid: {
    backgroundColor: '#bdc3c7',
    padding: 10,
    borderRadius: 10,
  },
  gridRow: {
    flexDirection: 'row',
  },
  gridCell: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#7f8c8d',
    margin: 1,
    borderRadius: 5,
  },
  bombText: {
    fontSize: 24,
  },
  diamondText: {
    fontSize: 24,
  },
  hiddenCell: {
    fontSize: 14,
    opacity: 0.7,
  },

  inputSection: {
    padding: 15,
    backgroundColor: '#f8f9fa',
    borderTopWidth: 2,
    borderTopColor: '#dfe6e9',
  },
  inputContainer: {
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 14,
    color: '#2c3e50',
    marginBottom: 8,
    fontWeight: '500',
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#bdc3c7',
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    textAlign: 'center',
  },

  quickBetContainer: {
    marginBottom: 15,
  },
  quickBetTitle: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 8,
  },
  quickBetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quickBetButton: {
    flex: 1,
    marginHorizontal: 5,
    padding: 10,
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#bdc3c7',
    alignItems: 'center',
  },
  quickBetButtonActive: {
    borderColor: '#3498db',
    backgroundColor: '#e8f4fd',
  },
  quickBetText: {
    fontSize: 14,
    color: '#2c3e50',
    fontWeight: '500',
  },

  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    flex: 1,
    marginHorizontal: 5,
    padding: 15,
    borderRadius: 15,
    alignItems: 'center',
  },
  resetButton: {
    backgroundColor: '#95a5a6',
  },
  playButton: {
    backgroundColor: '#9b59b6',
  },
  playButtonDisabled: {
    backgroundColor: '#bdc3c7',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },

  historySection: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 15,
  },
  historyTitle: { 
    fontSize: 18, 
    fontWeight: 'bold', 
    marginBottom: 10,
    color: '#2c3e50'
  },
  historyContainer: { 
    flex: 1,
  },
  historyItem: {
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
    marginVertical: 3,
  },
  historyTime: {
    fontSize: 12,
    color: '#7f8c8d',
    marginBottom: 2,
  },
  historyBet: {
    fontSize: 14,
    color: '#2c3e50',
    marginBottom: 2,
  },
  historyResult: {
    fontSize: 14,
    color: '#34495e',
    marginBottom: 2,
  },
  historyWin: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  winText: { 
    color: '#27ae60' 
  },
  loseText: { 
    color: '#e74c3c' 
  },
  noHistory: { 
    textAlign: 'center', 
    fontSize: 16, 
    color: '#95a5a6', 
    marginTop: 20,
    fontStyle: 'italic'
  },
});