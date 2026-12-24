package android.bluetooth;

import java.util.*;

public class BluetoothGattService { final Map<String, BluetoothGattCharacteristic> ch = new LinkedHashMap<>(); public BluetoothGattCharacteristic getCharacteristic(UUID u) { return ch.get(u.toString()); } }
