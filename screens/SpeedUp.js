import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Dimensions,
  ScrollView,
  Alert,
  Animated,
  Easing,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SCREEN_WIDTH = Dimensions.get('window').width;

export default function SpeedUp({ navigation }) {
  const [money, setMoney] = useState(1000);
  const [betAmount, setBetAmount] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentMultiplier, setCurrentMultiplier] = useState(1.0);
  const [displayMultiplier, setDisplayMultiplier] = useState('1.000');
  const [history, setHistory] = useState([]);
  const [showRules, setShowRules] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [crashedAt, setCrashedAt] = useState(0);
  const [autoCashout, setAutoCashout] = useState('');
  
  const progressAnim = useRef(new Animated.Value(0)).current;
  const multiplierAnim = useRef(new Animated.Value(1)).current;
  const gameInterval = useRef(null);
  const currentStep = useRef(0);

  useEffect(() => {
    const listener = multiplierAnim.addListener(({ value }) => {
      setDisplayMultiplier(value.toFixed(3));
    });

    return () => {
      multiplierAnim.removeListener(listener);
    };
  }, []);

  useEffect(() => {
    (async () => {
      const u = await AsyncStorage.getItem('user');
      if (!u) return;
      const parsed = JSON.parse(u);
      setMoney(parsed.money || 1000);
      
      const hasSeenRules = await AsyncStorage.getItem('hasSeenSpeedUpRules');
      if (!hasSeenRules) {
        setShowRules(true);
        await AsyncStorage.setItem('hasSeenSpeedUpRules', 'true');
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

  // Hàm tính xác suất thất bại (crash)
  const getCrashPoint = () => {
    const random = Math.random();
    const crashChance = 0.01 + (currentMultiplier * 0.005);
    
    if (random < crashChance) {
      return currentMultiplier;
    }
    
    const increment = 0.01 + (Math.random() * 0.05);
    return currentMultiplier + increment;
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

    // Reset game state
    setMoney(money - bet);
    setCurrentMultiplier(1.0);
    setDisplayMultiplier('1.000');
    setGameOver(false);
    setCrashedAt(0);
    setIsPlaying(true);
    currentStep.current = 0;
    
    progressAnim.setValue(0);
    multiplierAnim.setValue(1);

    // Bắt đầu game loop
    gameInterval.current = setInterval(() => {
      currentStep.current++;
      
      const newMultiplier = getCrashPoint();
      
      if (newMultiplier <= currentMultiplier) {
        // CRASH! Game over
        clearInterval(gameInterval.current);
        endGame(false, newMultiplier);
        return;
      }

      setCurrentMultiplier(newMultiplier);

      // Kiểm tra auto cashout
      if (autoCashout && parseFloat(autoCashout) <= newMultiplier) {
        cashOutEarly();
        return;
      }

      // Cập nhật animation
      Animated.parallel([
        Animated.timing(progressAnim, {
          toValue: currentStep.current / 200,
          duration: 100,
          useNativeDriver: false,
        }),
        Animated.timing(multiplierAnim, {
          toValue: newMultiplier,
          duration: 100,
          easing: Easing.out(Easing.ease),
          useNativeDriver: false,
        })
      ]).start();

      // Tự động crash nếu đạt 2.5x
      if (newMultiplier >= 2.5) {
        clearInterval(gameInterval.current);
        endGame(true, 2.5);
      }

    }, 100);
  };

  const cashOutEarly = async () => {
    if (!isPlaying) return;
    
    clearInterval(gameInterval.current);
    
    const bet = parseInt(betAmount);
    const winAmount = Math.floor(bet * currentMultiplier);
    const netWin = winAmount - bet;
    
    const newMoney = money + winAmount;
    await saveMoney(newMoney);
    
    Alert.alert(
      '💰 DỪNG THÀNH CÔNG!', 
      `Bạn nhận được ${winAmount.toLocaleString()} 💰\nTỷ lệ: x${currentMultiplier.toFixed(3)}\nLợi nhuận: +${netWin.toLocaleString()} 💰`
    );

    const historyItem = {
      betAmount: bet,
      winAmount: winAmount,
      multiplier: parseFloat(currentMultiplier.toFixed(3)),
      crashed: false,
      time: new Date().toLocaleTimeString(),
      earlyCashout: true
    };

    setHistory([historyItem, ...history]);
    setIsPlaying(false);
    setGameOver(false); // Reset gameOver khi cashout thành công
  };

  const endGame = async (isManualCrash, crashMultiplier) => {
    setIsPlaying(false);
    setGameOver(true);
    setCrashedAt(crashMultiplier);

    const bet = parseInt(betAmount);
    
    if (isManualCrash) {
      // Đạt 2.5x - thắng lớn
      const winAmount = Math.floor(bet * 2.5);
      const newMoney = money + winAmount;
      await saveMoney(newMoney);
      
      Alert.alert(
        '🎉 ĐẠT ĐÍCH 2.5x!', 
        `Bạn thắng ${winAmount.toLocaleString()} 💰\nTỷ lệ tối đa: x2.500`
      );

      const historyItem = {
        betAmount: bet,
        winAmount: winAmount,
        multiplier: 2.5,
        crashed: false,
        time: new Date().toLocaleTimeString(),
        earlyCashout: false
      };
      setHistory([historyItem, ...history]);
      setGameOver(false); // Reset gameOver khi thắng
    } else {
      // CRASH - mất hết
      Alert.alert(
        '💥 THẤT BẠI!', 
        `Game kết thúc ở x${crashMultiplier.toFixed(3)}\nMất ${bet.toLocaleString()} 💰`
      );

      const historyItem = {
        betAmount: bet,
        winAmount: 0,
        multiplier: parseFloat(crashMultiplier.toFixed(3)),
        crashed: true,
        time: new Date().toLocaleTimeString(),
        earlyCashout: false
      };
      setHistory([historyItem, ...history]);
      // Giữ gameOver = true khi thua để không cho chơi lại ngay
    }
  };

  const resetGame = () => {
    clearInterval(gameInterval.current);
    setIsPlaying(false);
    setGameOver(false);
    setCurrentMultiplier(1.0);
    setDisplayMultiplier('1.000');
    setCrashedAt(0);
    progressAnim.setValue(0);
    multiplierAnim.setValue(1);
    setBetAmount(''); // Reset bet amount
  };

  const quickSelectBet = (amount) => {
    setBetAmount(amount.toString());
  };

  const quickSetAutoCashout = (multiplier) => {
    setAutoCashout(multiplier);
  };

  return (
    <View style={styles.container}>
      {/* Navbar */}
      <View style={styles.navbar}>
        <TouchableOpacity onPress={() => navigation.replace('Home')}>
          <Text style={styles.navButton}>🏠 Trang chủ</Text>
        </TouchableOpacity>
        <Text style={styles.navTitle}>TĂNG TỐC</Text>
      </View>

      {/* Tiền */}
      <Text style={styles.money}>💰 Niềm tin: {money.toLocaleString()}</Text>

      {/* Màn hình game chính */}
      <View style={styles.gameContainer}>
        <View style={styles.multiplierDisplay}>
          <Text style={styles.multiplierText}>
            {displayMultiplier}x
          </Text>
          <Text style={styles.multiplierLabel}>TỶ LỆ HIỆN TẠI</Text>
        </View>

        <View style={styles.progressBar}>
          <Animated.View 
            style={[
              styles.progressFill,
              {
                width: progressAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%'],
                }),
                backgroundColor: gameOver ? '#e74c3c' : '#27ae60'
              }
            ]}
          />
        </View>

        {gameOver && (
          <View style={styles.crashInfo}>
            <Text style={styles.crashText}>
              💥 THẤT BẠI Ở {crashedAt.toFixed(3)}x
            </Text>
          </View>
        )}

        {/* Nút điều khiển */}
        {isPlaying ? (
          <TouchableOpacity
            style={styles.cashOutButton}
            onPress={cashOutEarly}
          >
            <Text style={styles.cashOutText}>
              DỪNG LẠI - NHẬN {Math.floor(parseInt(betAmount || 0) * currentMultiplier).toLocaleString()} 💰
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[
              styles.startButton,
              (!betAmount || gameOver) && styles.startButtonDisabled
            ]}
            onPress={gameOver ? resetGame : startGame}
            disabled={!betAmount || gameOver}
          >
            <Text style={styles.startButtonText}>
              {gameOver ? 'CHƠI LẠI' : `BẮT ĐẦU (${parseInt(betAmount || 0).toLocaleString()}💰)`}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Luật chơi */}
      {showRules && (
        <View style={styles.rulesContainer}>
          <View style={styles.rulesHeader}>
            <Text style={styles.rulesTitle}>📋 LUẬT CHƠI TĂNG TỐC:</Text>
            <TouchableOpacity 
              style={styles.closeRulesButton}
              onPress={() => setShowRules(false)}
            >
              <Text style={styles.closeRulesText}>✕</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.rule}>• Đặt cược và bắt đầu game</Text>
          <Text style={styles.rule}>• Tỷ lệ nhân bắt đầu từ 1.00x và tăng dần</Text>
          <Text style={styles.rule}>• Có thể DỪNG bất cứ lúc nào để nhận thưởng</Text>
          <Text style={styles.rule}>• Game có thể KẾT THÚC ngẫu nhiên bất cứ lúc nào</Text>
          <Text style={styles.rule}>• Khi game kết thúc: MẤT HẾT tiền cược</Text>
          <Text style={styles.rule}>• Tỷ lệ tối đa: 2.5x (tự động dừng)</Text>
          <Text style={styles.rule}>• Có thể thất bại ngay ở 1.01x hoặc bất kỳ điểm nào</Text>
          <TouchableOpacity 
            style={styles.understandButton}
            onPress={() => setShowRules(false)}
          >
            <Text style={styles.understandText}>ĐÃ HIỂU!</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Auto Cashout */}
      <View style={styles.autoSection}>
        <Text style={styles.autoTitle}>Auto Cashout:</Text>
        <TextInput
          style={styles.autoInput}
          keyboardType="numeric"
          value={autoCashout}
          onChangeText={setAutoCashout}
          placeholder="Nhập tỷ lệ..."
          editable={!isPlaying}
        />
        <View style={styles.autoQuickButtons}>
          {['1.5', '1.8', '2.0', '2.3'].map(multiplier => (
            <TouchableOpacity
              key={multiplier}
              style={[
                styles.autoQuickButton,
                autoCashout === multiplier && styles.autoQuickButtonActive
              ]}
              onPress={() => quickSetAutoCashout(multiplier)}
              disabled={isPlaying}
            >
              <Text style={styles.autoQuickText}>x{multiplier}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Nhập cược */}
      <View style={styles.betSection}>
        <Text style={styles.betLabel}>Tiền cược (💰)</Text>
        <TextInput
          style={styles.betInput}
          keyboardType="numeric"
          value={betAmount}
          onChangeText={setBetAmount}
          placeholder="Nhập tiền cược..."
          editable={!isPlaying && !gameOver}
        />
        
        <View style={styles.quickBetContainer}>
          <Text style={styles.quickBetTitle}>Chọn nhanh:</Text>
          <View style={styles.quickBetRow}>
            {[10, 50, 100, 500].map(amount => (
              <TouchableOpacity
                key={amount}
                style={[
                  styles.quickBetButton,
                  betAmount === amount.toString() && styles.quickBetButtonActive
                ]}
                onPress={() => quickSelectBet(amount)}
                disabled={isPlaying || gameOver}
              >
                <Text style={styles.quickBetText}>{amount.toLocaleString()}💰</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {/* Lịch sử */}
      <View style={styles.historySection}>
        <Text style={styles.historyTitle}>📜 LỊCH SỬ CHƠI</Text>
        <ScrollView style={styles.historyContainer}>
          {history.length === 0 ? (
            <Text style={styles.noHistory}>Chưa có lượt chơi nào</Text>
          ) : (
            history.map((h, idx) => (
              <View key={idx} style={styles.historyItem}>
                <Text style={styles.historyTime}>{h.time}</Text>
                <Text style={styles.historyBet}>
                  Cược: {h.betAmount.toLocaleString()}💰 → {h.multiplier.toFixed(3)}x
                  {h.earlyCashout && ' ⏹️'}
                </Text>
                <Text style={[
                  styles.historyWin,
                  h.winAmount > 0 ? styles.winText : styles.loseText
                ]}>
                  {h.winAmount > 0 
                    ? `THẮNG: +${(h.winAmount - h.betAmount).toLocaleString()}💰` 
                    : `THUA: -${h.betAmount.toLocaleString()}💰`
                  }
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

  gameContainer: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f8f9fa',
    marginHorizontal: 15,
    borderRadius: 15,
    marginBottom: 15,
  },
  multiplierDisplay: {
    alignItems: 'center',
    marginBottom: 20,
  },
  multiplierText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  multiplierLabel: {
    fontSize: 14,
    color: '#7f8c8d',
    marginTop: 5,
  },
  progressBar: {
    width: '100%',
    height: 10,
    backgroundColor: '#ecf0f1',
    borderRadius: 5,
    marginBottom: 20,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 5,
  },
  crashInfo: {
    backgroundColor: '#e74c3c',
    padding: 10,
    borderRadius: 10,
    marginBottom: 15,
  },
  crashText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  cashOutButton: {
    backgroundColor: '#f39c12',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    width: '100%',
    alignItems: 'center',
  },
  cashOutText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  startButton: {
    backgroundColor: '#27ae60',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    width: '100%',
    alignItems: 'center',
  },
  startButtonDisabled: {
    backgroundColor: '#bdc3c7',
  },
  startButtonText: {
    color: '#fff',
    fontSize: 18,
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

  autoSection: {
    backgroundColor: '#fff8e1',
    padding: 15,
    marginHorizontal: 15,
    borderRadius: 10,
    marginBottom: 15,
  },
  autoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#e65100',
    marginBottom: 10,
  },
  autoInput: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#ffd54f',
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 10,
  },
  autoQuickButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  autoQuickButton: {
    flex: 1,
    marginHorizontal: 5,
    padding: 10,
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#ffd54f',
    alignItems: 'center',
  },
  autoQuickButtonActive: {
    backgroundColor: '#ffd54f',
  },
  autoQuickText: {
    fontSize: 14,
    color: '#e65100',
    fontWeight: '500',
  },

  betSection: {
    padding: 15,
    backgroundColor: '#f8f9fa',
    marginHorizontal: 15,
    borderRadius: 10,
    marginBottom: 15,
  },
  betLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 10,
  },
  betInput: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#bdc3c7',
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 15,
  },
  quickBetContainer: {
    marginBottom: 10,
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