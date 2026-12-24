package android.bluetooth;

import android.content.Context;

public class BluetoothDevice { public static final int TRANSPORT_LE = 2, BOND_BONDED = 12, BOND_NONE = 10, BOND_BONDING = 11; final String a; BluetoothDevice(String a) { this.a = a; } public String getAddress() { return a; } public String getName() { return ""; } public int getBondState() { return BOND_BONDED; } public boolean createBond() { return false; } public BluetoothGatt connectGatt(Context c, boolean auto, BluetoothGattCallback b) { return new BluetoothGatt(this, auto, b); } public BluetoothGatt connectGatt(Context c, boolean auto, BluetoothGattCallback b, int t) { return connectGatt(c, auto, b); } }
