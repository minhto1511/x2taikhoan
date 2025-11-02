import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LoginScreen from './screens/LoginScreen';
import RegisterScreen from './screens/RegisterScreen';
import HomeScreen from './screens/HomeScreen';
import GachaScreen from './screens/GachaScreen';
import TopUpScreen from './screens/TopUpScreen';
import BauTom from './screens/BauTom';
import Withdraw from './screens/WithdrawScreen';
import TaiXiu from './screens/TaiXiu';
import DoanSo from './screens/NumberGuess';
import DaoVang from './screens/SweepMiner';


const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Login" screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="Gacha" component={GachaScreen} />
        <Stack.Screen name="TopUp" component={TopUpScreen} />
        <Stack.Screen name="BauTom" component={BauTom} />
        <Stack.Screen name="TaiXiu" component={TaiXiu} />
        <Stack.Screen name="Withdraw" component={Withdraw} />
        <Stack.Screen name="DoanSo" component={DoanSo} />
        <Stack.Screen name="DaoVang" component={DaoVang} />

      </Stack.Navigator>
    </NavigationContainer>
  );
}
