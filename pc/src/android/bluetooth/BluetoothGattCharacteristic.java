package android.bluetooth;

public class BluetoothGattCharacteristic { public static final int WRITE_TYPE_DEFAULT = 2, WRITE_TYPE_NO_RESPONSE = 1, PROPERTY_WRITE_NO_RESPONSE = 4, PROPERTY_WRITE = 8; public int getProperties() { return 0; } public java.util.UUID getUuid() { return null; } public BluetoothGattDescriptor getDescriptor(java.util.UUID u) { return null; } public byte[] getValue() { return null; } public boolean setValue(byte[] b) { return false; } public void setWriteType(int t) {} }
