package android.bluetooth;

import android.content.Context;

public class BluetoothDevice { public static final int TRANSPORT_LE = 2, BOND_BONDED = 12, BOND_NONE = 10, BOND_BONDING = 11; public String getAddress() { return ""; } public String getName() { return ""; } public int getBondState() { return 10; } public boolean createBond() { return false; } public BluetoothGatt connectGatt(Context c, boolean a, BluetoothGattCallback b) { return null; } public BluetoothGatt connectGatt(Context c, boolean a, BluetoothGattCallback b, int t) { return null; } }
