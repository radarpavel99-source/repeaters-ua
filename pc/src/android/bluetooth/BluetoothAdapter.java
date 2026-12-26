package android.bluetooth;

public class BluetoothAdapter { public boolean isEnabled() { return true; } public BluetoothDevice getRemoteDevice(String a) { return new BluetoothDevice(a); } public java.util.Set<BluetoothDevice> getBondedDevices() { return new java.util.HashSet<>(); } public android.bluetooth.le.BluetoothLeScanner getBluetoothLeScanner() { return new android.bluetooth.le.BluetoothLeScanner(); } }
