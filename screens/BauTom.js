import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ScrollView,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const symbols = ['🥒', '🦀', '🐟', '🐓', '🦐', '🦌']; // Bầu, Cua, Cá, Gà, Tôm, Nai
const SCREEN_WIDTH = Dimensions.get('window').width;

export default function BauTomCa({ navigation }) {
  const [money, setMoney] = useState(1000);
  const [betAmounts, setBetAmounts] = useState({}); // { '🦌': 50, '🐟': 50 }
  const [isRolling, setIsRolling] = useState(false);
  const [results, setResults] = useState(['❓', '❓', '❓']);
  const [history, setHistory] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedSymbol, setSelectedSymbol] = useState('');
  const [betInput, setBetInput] = useState('');
  const [showRules, setShowRules] = useState(false); // Thêm state này

  const scrollViewRef = useRef();

  useEffect(() => {
    (async () => {
      const u = await AsyncStorage.getItem('user');
      if (!u) return;
      const parsed = JSON.parse(u);
      setMoney(parsed.money || 1000);
      
      // Kiểm tra xem đã hiển thị luật chơi chưa
      const hasSeenRules = await AsyncStorage.getItem('hasSeenBauTomCaRules');
      if (!hasSeenRules) {
        setShowRules(true);
        await AsyncStorage.setItem('hasSeenBauTomCaRules', 'true');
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

  const roll = async () => {
    if (Object.keys(betAmounts).length === 0) {
      Alert.alert('Cảnh báo', 'Hãy đặt cược ít nhất 1 con!');
      return;
    }
    if (isRolling) return;

    const totalBet = Object.values(betAmounts).reduce((a, b) => a + b, 0);
    if (money < totalBet) {
      Alert.alert('Cảnh báo', 'Không đủ tiền để cược!');
      return;
    }

    setIsRolling(true);
    let newMoney = money - totalBet;
    setMoney(newMoney);

    // Reset kết quả
    setResults(['🎲', '🎲', '🎲']);

    const final = [
      symbols[Math.floor(Math.random() * symbols.length)],
      symbols[Math.floor(Math.random() * symbols.length)],
      symbols[Math.floor(Math.random() * symbols.length)],
    ];

    console.log('Kết quả xúc xắc:', final);

    // Hiển thị từng kết quả sau mỗi giây
    setTimeout(() => {
      setResults([final[0], '🎲', '🎲']);
    }, 1000);

    setTimeout(() => {
      setResults([final[0], final[1], '🎲']);
    }, 2000);

    setTimeout(async () => {
      // Hiển thị kết quả cuối cùng
      setResults([final[0], final[1], final[2]]);

      // Tính tiền thắng
      let win = 0;
      Object.keys(betAmounts).forEach((s) => {
        const count = final.filter((f) => f === s).length;
        if (count > 0) win += betAmounts[s] * 2 * count;
      });
      newMoney += win;
      await saveMoney(newMoney);

      const historyItem = {
        betAmounts: {...betAmounts},
        result: [...final],
        win,
        totalBet,
        time: new Date().toLocaleTimeString(),
      };
      setHistory([historyItem, ...history]);

      setIsRolling(false);

      // Cuộn xuống để xem lịch sử mới
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      }, 100);

      if (win > 0) {
        Alert.alert('🎉 THẮNG LỚN!', `Bạn thắng ${win} 💰!\nTiền thực nhận: +${win - totalBet} 💰`);
      } else {
        Alert.alert('😢 THUA RỒI', `Bạn thua mất ${totalBet} 💰\nHãy thử lại nhé!`);
      }
    }, 3000);
  };

  const openBetModal = (symbol) => {
    setSelectedSymbol(symbol);
    setBetInput(betAmounts[symbol] ? betAmounts[symbol].toString() : '');
    setModalVisible(true);
  };

  const confirmBet = () => {
    const num = parseInt(betInput) || 0;
    if (num < 1) {
      Alert.alert('Lỗi', 'Vui lòng nhập số tiền cược tối thiểu 1!');
      return;
    }

    setBetAmounts((prev) => ({
      ...prev,
      [selectedSymbol]: num
    }));
    setModalVisible(false);
    setBetInput('');
  };

  const clearBet = (symbol) => {
    setBetAmounts((prev) => {
      const newBet = { ...prev };
      delete newBet[symbol];
      return newBet;
    });
  };

  const clearAllBets = () => {
    setBetAmounts({});
  };

  const getTotalBet = () => {
    return Object.values(betAmounts).reduce((a, b) => a + b, 0);
  };

  // Chia symbols thành 2 hàng, mỗi hàng 3 cột
  const renderBetGrid = () => {
    const rows = [];
    for (let i = 0; i < symbols.length; i += 3) {
      const rowSymbols = symbols.slice(i, i + 3);
      rows.push(
        <View key={i} style={styles.betRow}>
          {rowSymbols.map((s) => (
            <TouchableOpacity
              key={s}
              style={[
                styles.betItem,
                betAmounts[s] && styles.betItemActive
              ]}
              onPress={() => openBetModal(s)}
              disabled={isRolling}
            >
              <Text style={styles.betSymbol}>{s}</Text>
              {betAmounts[s] ? (
                <View style={styles.betAmountContainer}>
                  <Text style={styles.betAmount}>{betAmounts[s]}💰</Text>
                  <TouchableOpacity 
                    style={styles.removeBetButton}
                    onPress={() => clearBet(s)}
                    disabled={isRolling}
                  >
                    <Text style={styles.removeBetText}>✕</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <Text style={styles.betPlaceholder}>Đặt cược</Text>
              )}
            </TouchableOpacity>
          ))}
        </View>
      );
    }
    return rows;
  };

  return (
    <View style={styles.container}>
      {/* Navbar */}
      <View style={styles.navbar}>
        <TouchableOpacity onPress={() => navigation.replace('Home')}>
          <Text style={styles.navButton}>🏠 Trang chủ</Text>
        </TouchableOpacity>
        <Text style={styles.navTitle}>Du Ngoạn Giang Sơn</Text>
      </View>

      {/* Tiền */}
      <Text style={styles.money}>💰 Niềm tin: {money}</Text>

      {/* Kết quả xúc xắc */}
      <View style={styles.resultsContainer}>
        <View style={styles.diceRow}>
          {results.map((symbol, index) => (
            <View key={index} style={styles.diceBox}>
              <Text style={styles.diceText}>{symbol}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.resultsLabel}>Bạn gặp được</Text>
      </View>

      {/* Nút lắc */}
      <TouchableOpacity
        style={[
          styles.rollButton,
          isRolling && styles.rollButtonDisabled
        ]}
        onPress={roll}
        disabled={isRolling || getTotalBet() === 0}
      >
        <Text style={styles.rollText}>
          {isRolling ? 'Đang trên đường' : `Tiến hành Du Ngoạn (${getTotalBet()}💰)`}
        </Text>
      </TouchableOpacity>

      {/* Luật chơi - CHỈ HIỂN THỊ 1 LẦN KHI VÀO GAME */}
      {showRules && (
        <View style={styles.rulesContainer}>
          <View style={styles.rulesHeader}>
            <Text style={styles.rulesTitle}>📋 LUẬT CHƠI:</Text>
            <TouchableOpacity 
              style={styles.closeRulesButton}
              onPress={() => setShowRules(false)}
            >
              <Text style={styles.closeRulesText}>✕</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.rule}>• Nhấn vào con vật để đặt cược</Text>
          <Text style={styles.rule}>• Mỗi con vật xuất hiện: Thắng x2 số cược</Text>
          <Text style={styles.rule}>• Ví dụ: Cược 10💰 vào 🐟, ra 2 🐟: Thắng 40💰</Text>
          <Text style={styles.rule}>• Kết quả hiển thị từng cái sau 1 giây</Text>
          <TouchableOpacity 
            style={styles.understandButton}
            onPress={() => setShowRules(false)}
          >
            <Text style={styles.understandText}>ĐÃ HIỂU!</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Bàn cược - DẠNG 3x2 */}
      <View style={styles.betSection}>
        <View style={styles.betHeader}>
          <Text style={styles.betTitle}>BÀN CƯỢC</Text>
          <TouchableOpacity 
            style={styles.clearButton} 
            onPress={clearAllBets}
            disabled={isRolling}
          >
            <Text style={styles.clearText}>Xóa hết</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.betGrid}>
          {renderBetGrid()}
        </View>

        <View style={styles.betSummary}>
          <Text style={styles.totalBet}>
            Tổng cược: <Text style={{ fontWeight: 'bold' }}>{getTotalBet()} 💰</Text>
          </Text>
        </View>
      </View>

      {/* Lịch sử - CHO CUỘN */}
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
                  Cược: {Object.entries(h.betAmounts).map(([s, a]) => `${s}${a}💰`).join(' ')}
                </Text>
                <Text style={styles.historyResult}>
                  Kết quả: {h.result.join(' ')}
                </Text>
                <Text style={[
                  styles.historyWin,
                  h.win > 0 ? styles.winText : styles.loseText
                ]}>
                  {h.win > 0 ? `Thắng: +${h.win - h.totalBet}💰` : `Thua: -${h.totalBet}💰`}
                </Text>
              </View>
            ))
          )}
        </ScrollView>
      </View>

      {/* Modal đặt cược */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Đặt cược cho {selectedSymbol}</Text>
            <TextInput
              style={styles.modalInput}
              keyboardType="numeric"
              value={betInput}
              onChangeText={setBetInput}
              placeholder="Nhập số tiền..."
              autoFocus={true}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.modalButtonCancel}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.modalButtonText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.modalButtonConfirm}
                onPress={confirmBet}
              >
                <Text style={styles.modalButtonText}>Xác nhận</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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

  resultsContainer: {
    alignItems: 'center',
    marginVertical: 15,
    padding: 20,
    backgroundColor: '#f8f9fa',
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#dfe6e9',
    marginHorizontal: 15,
  },
  diceRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    width: '100%',
  },
  diceBox: {
    width: 70,
    height: 70,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 15,
    borderWidth: 3,
    borderColor: '#bdc3c7',
  },
  diceText: {
    fontSize: 36,
  },
  resultsLabel: {
    fontSize: 16,
    color: '#7f8c8d',
    marginTop: 10,
    fontWeight: '500',
  },

  rollButton: {
    backgroundColor: '#9b59b6',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    marginVertical: 15,
    alignItems: 'center',
    marginHorizontal: 15,
  },
  rollButtonDisabled: {
    backgroundColor: '#bdc3c7',
  },
  rollText: { 
    color: '#fff', 
    fontSize: 18, 
    fontWeight: 'bold' 
  },

  // Luật chơi styles - CẬP NHẬT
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

  betSection: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderTopWidth: 2,
    borderTopColor: '#dfe6e9',
    flex: 1,
  },
  betHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  betTitle: { 
    fontSize: 18, 
    fontWeight: 'bold', 
    color: '#2c3e50'
  },
  clearButton: {
    backgroundColor: '#e74c3c',
    paddingHorizontal: 15,
    paddingVertical: 6,
    borderRadius: 15,
  },
  clearText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  betGrid: {
    // Không cần flexDirection row vì đã dùng rows
  },
  betRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  betItem: {
    width: '31%', // 3 cột nên mỗi cột chiếm ~31% (100%/3 - margin)
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#fff',
    borderRadius: 15,
    borderWidth: 2,
    borderColor: '#bdc3c7',
  },
  betItemActive: {
    borderColor: '#3498db',
    backgroundColor: '#e8f4fd',
  },
  betSymbol: { 
    fontSize: 36, 
    marginBottom: 6 
  },
  betAmountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  betAmount: {
    fontSize: 14,
    color: '#27ae60',
    fontWeight: 'bold',
    marginRight: 6,
  },
  removeBetButton: {
    backgroundColor: '#e74c3c',
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeBetText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  betPlaceholder: {
    fontSize: 12,
    color: '#7f8c8d',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  betSummary: {
    marginTop: 10,
    alignItems: 'center',
  },
  totalBet: {
    fontSize: 16,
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

  // Modal styles
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    width: '80%',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#2c3e50',
  },
  modalInput: {
    borderWidth: 2,
    borderColor: '#3498db',
    borderRadius: 10,
    padding: 10,
    fontSize: 18,
    textAlign: 'center',
    width: '100%',
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  modalButtonCancel: {
    backgroundColor: '#95a5a6',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    flex: 1,
    marginRight: 10,
    alignItems: 'center',
  },
  modalButtonConfirm: {
    backgroundColor: '#3498db',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    flex: 1,
    marginLeft: 10,
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});