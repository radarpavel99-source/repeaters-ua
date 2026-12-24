package android.bluetooth;

public class BluetoothGattDescriptor { public static final byte[] ENABLE_NOTIFICATION_VALUE = {1, 0}, ENABLE_INDICATION_VALUE = {2, 0}; final BluetoothGattCharacteristic c; BluetoothGattDescriptor(BluetoothGattCharacteristic c) { this.c = c; } public boolean setValue(byte[] b) { return true; } public BluetoothGattCharacteristic getCharacteristic() { return c; } }
