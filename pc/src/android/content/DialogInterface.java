package android.content;

public interface DialogInterface { interface OnClickListener { void onClick(DialogInterface d, int w); } interface OnDismissListener { void onDismiss(DialogInterface d); } }
