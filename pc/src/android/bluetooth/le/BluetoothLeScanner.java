package android.bluetooth.le;

import java.util.List;

/** На ПК пошуку за адресою немає: одразу кажемо про це, щоб під'єднання не чекало даремно. */
public class BluetoothLeScanner { public void startScan(List<ScanFilter> f, ScanSettings s, ScanCallback c) { c.onScanFailed(4); } public void stopScan(ScanCallback c) {} }
