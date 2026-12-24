package android.bluetooth;

public class BluetoothAdapter { public boolean isEnabled() { return true; } public BluetoothDevice getRemoteDevice(String a) { return new BluetoothDevice(a); } public android.bluetooth.le.BluetoothLeScanner getBluetoothLeScanner() { return new android.bluetooth.le.BluetoothLeScanner(); } }
