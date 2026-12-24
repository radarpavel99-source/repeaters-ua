package android.bluetooth;

import java.util.UUID;

public class BluetoothGattCharacteristic { public static final int WRITE_TYPE_DEFAULT = 2, WRITE_TYPE_NO_RESPONSE = 1, PROPERTY_WRITE_NO_RESPONSE = 4, PROPERTY_WRITE = 8; final UUID u; final int p; final BluetoothGattDescriptor d; byte[] v = {}; int type = 2; BluetoothGattCharacteristic(UUID u, int p) { this.u = u; this.p = p; d = (p & 48) != 0 ? new BluetoothGattDescriptor(this) : null; } public int getProperties() { return p; } public UUID getUuid() { return u; } public BluetoothGattDescriptor getDescriptor(UUID x) { return d; } public byte[] getValue() { return v; } public boolean setValue(byte[] b) { v = b; return true; } public void setWriteType(int t) { type = t; } }
