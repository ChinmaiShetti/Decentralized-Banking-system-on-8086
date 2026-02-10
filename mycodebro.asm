org 100h

;=============================================================================
; BANKING SYSTEM WITH STABLE FILE EXPORT
;=============================================================================

jmp banking_entry

;=============================================================================
; DATA SECTION
;=============================================================================

balances    dw 5 dup(0)
acc_status  db 5 dup(0)
pins        db 5 dup(0)
txn_count   db 5 dup(0)
last_txn    db 5 dup('N')

curr_acc    db ?
temp_acc    db ?
choice_input db ?

filename    db "BANKDATA.TXT",0
filehandle  dw ?
linebuffer  db 20 dup(0)

menu_msg db 13,10,"===== BLOCKCHAIN BANKING SYSTEM =====",13,10
db "1. Create Account",13,10
db "2. Deposit Amount",13,10
db "3. Withdraw Amount",13,10
db "4. Check Balance",13,10
db "5. Transfer Funds",13,10
db "6. Transaction History",13,10
db "7. Change PIN",13,10
db "8. View All Accounts",13,10
db "9. Export to Blockchain",13,10
db "0. Exit",13,10
db "Enter choice: $"

acc_sel_msg db 13,10,"Enter account number (0-4): $"
pin_msg     db 13,10,"Set PIN (0-9): $"
pin_check   db 13,10,"Enter PIN: $"
new_pin_msg db 13,10,"Enter new PIN (0-9): $"
confirm_pin db 13,10,"Confirm PIN (0-9): $"

acc_msg     db 13,10,"Account created successfully!",13,10,"$"
dep_type    db 13,10,"Select denomination:",13,10
db "1. Re 1  2. Re 10  3. Re 100",13,10
db "Enter choice (1-3): $"
dep_notes   db 13,10,"Enter number of notes (0-9): $"
dep_ok      db 13,10,"Deposit successful!",13,10,"$"
wit_ok      db 13,10,"Withdrawal successful!",13,10,"$"

bal_msg     db 13,10,"Current balance: $"
txn_msg     db 13,10,"Total transactions: $"
last_msg    db 13,10,"Last transaction: $"
acct_msg    db 13,10,"Account number: $"

transfer_msg db 13,10,"Enter recipient account (0-4): $"
transfer_amt db 13,10,"Enter amount (0-9): $"
transfer_ok  db 13,10,"Transfer successful!",13,10,"$"

pin_change_ok db 13,10,"PIN changed successfully!",13,10,"$"
pin_mismatch  db 13,10,"PINs do not match!",13,10,"$"

export_msg  db 13,10,"Exporting to blockchain...",13,10,"$"
export_ok   db 13,10,"Data exported successfully!",13,10
db "Check BANKDATA.TXT for blockchain data",13,10,"$"

ins_msg     db 13,10,"Insufficient balance!",13,10,"$"
inv_msg     db 13,10,"Invalid account!",13,10,"$"
pin_err     db 13,10,"Invalid PIN!",13,10,"$"
no_acc      db 13,10,"Account does not exist!",13,10,"$"
inv_choice  db 13,10,"Invalid choice!",13,10,"$"
same_acc    db 13,10,"Cannot transfer to same account!",13,10,"$"
acc_exists  db 13,10,"Account already exists!",13,10,"$"

all_acc_msg db 13,10,"=== ALL ACCOUNTS ===",13,10,"$"
acc_num     db 13,10,"Account: $"
acc_active  db " - ACTIVE, Balance: $"
acc_inactive db " - INACTIVE",13,10,"$"

sep_line    db 13,10,"=====================================",13,10,"$"

file_header db "BLOCKCHAIN BANKING DATA",13,10
            db "ACC,TYPE,BALANCE",13,10

;=============================================================================
; MAIN MENU
;=============================================================================

banking_entry:

menu:
mov ah, 09h
mov dx, offset menu_msg
int 21h

mov ah, 01h
int 21h
mov choice_input, al

cmp choice_input, '1'
je create_account
cmp choice_input, '2'
je deposit
cmp choice_input, '3'
je withdraw
cmp choice_input, '4'
je check_balance
cmp choice_input, '5'
je transfer_funds
cmp choice_input, '6'
je transaction_history
cmp choice_input, '7'
je change_pin
cmp choice_input, '8'
je view_all_accounts
cmp choice_input, '9'
je export_blockchain
cmp choice_input, '0'
je exit_program

mov ah, 09h
mov dx, offset inv_choice
int 21h
jmp menu

;=============================================================================
; HELPER FUNCTIONS
;=============================================================================

select_account:
mov ah, 09h
mov dx, offset acc_sel_msg
int 21h

mov ah, 01h
int 21h
sub al, '0'
cmp al, 0
jb invalid_account
cmp al, 4
ja invalid_account

mov curr_acc, al
ret

invalid_account:
mov ah, 09h
mov dx, offset inv_msg
int 21h
jmp menu

check_exists:
mov bl, curr_acc
cmp acc_status[bx], 1
jne no_account
ret

no_account:
mov ah, 09h
mov dx, offset no_acc
int 21h
jmp menu

verify_pin:
mov ah, 09h
mov dx, offset pin_check
int 21h

mov ah, 01h
int 21h
sub al, '0'
cmp al, 9
ja verify_pin

mov bl, curr_acc
cmp al, pins[bx]
jne pin_error
ret

pin_error:
mov ah, 09h
mov dx, offset pin_err
int 21h
jmp menu

;=============================================================================
; CREATE ACCOUNT
;=============================================================================

create_account:
call select_account

mov bl, curr_acc
cmp acc_status[bx], 1
je account_already_exists

mov acc_status[bx], 1
mov txn_count[bx], 0
mov last_txn[bx], 'C'

mov bx, 0
mov bl, curr_acc
shl bx, 1
mov word ptr balances[bx], 0

mov ah, 09h
mov dx, offset pin_msg
int 21h

mov ah, 01h
int 21h
sub al, '0'
cmp al, 9
ja create_account

mov bl, curr_acc
mov pins[bx], al

mov ah, 09h
mov dx, offset acc_msg
int 21h
jmp menu

account_already_exists:
mov ah, 09h
mov dx, offset acc_exists
int 21h
jmp menu

;=============================================================================
; DEPOSIT
;=============================================================================

deposit:
call select_account
call check_exists
call verify_pin

mov ah, 02h
mov dl, 13
int 21h
mov dl, 10
int 21h

mov ah, 09h
mov dx, offset dep_type
int 21h

mov ah, 01h
int 21h
sub al, '0'

cmp al, 1
je dep_ones
cmp al, 2
je dep_tens
cmp al, 3
je dep_hundreds

jmp deposit

dep_ones:
mov ax, 1
jmp dep_get_notes

dep_tens:
mov ax, 10
jmp dep_get_notes

dep_hundreds:
mov ax, 100

dep_get_notes:
mov cx, ax

mov ah, 09h
mov dx, offset dep_notes
int 21h

mov ah, 01h
int 21h
sub al, '0'
mov ah, 0

mul cx

mov bx, 0
mov bl, curr_acc
shl bx, 1
add balances[bx], ax

mov bl, curr_acc
inc txn_count[bx]
mov last_txn[bx], 'D'

mov ah, 09h
mov dx, offset dep_ok
int 21h
jmp menu

;=============================================================================
; WITHDRAW
;=============================================================================

withdraw:
call select_account
call check_exists
call verify_pin

mov ah, 02h
mov dl, 13
int 21h
mov dl, 10
int 21h

mov ah, 09h
mov dx, offset dep_type
int 21h

mov ah, 01h
int 21h
sub al, '0'

cmp al, 1
je wit_ones
cmp al, 2
je wit_tens
cmp al, 3
je wit_hundreds

jmp withdraw

wit_ones:
mov ax, 1
jmp wit_get_notes

wit_tens:
mov ax, 10
jmp wit_get_notes

wit_hundreds:
mov ax, 100

wit_get_notes:
mov cx, ax

mov ah, 09h
mov dx, offset dep_notes
int 21h

mov ah, 01h
int 21h
sub al, '0'
mov ah, 0

mul cx

mov bx, 0
mov bl, curr_acc
shl bx, 1
cmp balances[bx], ax
jb insufficient

sub balances[bx], ax

mov bl, curr_acc
inc txn_count[bx]
mov last_txn[bx], 'W'

mov ah, 09h
mov dx, offset wit_ok
int 21h
jmp menu

insufficient:
mov ah, 09h
mov dx, offset ins_msg
int 21h
jmp menu

;=============================================================================
; TRANSFER
;=============================================================================

transfer_funds:
call select_account
call check_exists
call verify_pin

mov ah, 09h
mov dx, offset transfer_msg
int 21h

mov ah, 01h
int 21h
sub al, '0'
cmp al, 0
jb invalid_account
cmp al, 4
ja invalid_account

mov temp_acc, al
mov bl, al
cmp acc_status[bx], 1
jne no_account

mov al, curr_acc
cmp al, temp_acc
je cannot_self_transfer

mov ah, 09h
mov dx, offset transfer_amt
int 21h

mov ah, 01h
int 21h
sub al, '0'
mov ah, 0

mov bx, 0
mov bl, curr_acc
shl bx, 1
cmp balances[bx], ax
jb insufficient

sub balances[bx], ax

mov bx, 0
mov bl, temp_acc
shl bx, 1
add balances[bx], ax

mov bl, curr_acc
inc txn_count[bx]
mov last_txn[bx], 'T'

mov ah, 09h
mov dx, offset transfer_ok
int 21h
jmp menu

cannot_self_transfer:
mov ah, 09h
mov dx, offset same_acc
int 21h
jmp menu

;=============================================================================
; CHANGE PIN
;=============================================================================

change_pin:
call select_account
call check_exists
call verify_pin

mov ah, 09h
mov dx, offset new_pin_msg
int 21h

mov ah, 01h
int 21h
sub al, '0'
cmp al, 9
ja change_pin
mov cl, al

mov ah, 09h
mov dx, offset confirm_pin
int 21h

mov ah, 01h
int 21h
sub al, '0'
cmp al, 9
ja change_pin

cmp al, cl
jne pin_not_match

mov bl, curr_acc
mov pins[bx], cl

mov ah, 09h
mov dx, offset pin_change_ok
int 21h
jmp menu

pin_not_match:
mov ah, 09h
mov dx, offset pin_mismatch
int 21h
jmp menu

;=============================================================================
; CHECK BALANCE
;=============================================================================

check_balance:
call select_account
call check_exists

mov ah, 09h
mov dx, offset acct_msg
int 21h

mov al, curr_acc
xor ah, ah
call print_number

mov ah, 09h
mov dx, offset bal_msg
int 21h

mov bx, 0
mov bl, curr_acc
shl bx, 1
mov ax, balances[bx]
call print_number

mov ah, 09h
mov dx, offset txn_msg
int 21h

mov bl, curr_acc
mov al, txn_count[bx]
xor ah, ah
call print_number

mov ah, 09h
mov dx, offset last_msg
int 21h

mov bl, curr_acc
mov dl, last_txn[bx]
mov ah, 02h
int 21h

jmp menu

;=============================================================================
; TRANSACTION HISTORY
;=============================================================================

transaction_history:
call select_account
call check_exists

mov ah, 09h
mov dx, offset sep_line
int 21h

mov ah, 09h
mov dx, offset txn_msg
int 21h

mov bl, curr_acc
mov al, txn_count[bx]
xor ah, ah
call print_number

mov ah, 09h
mov dx, offset sep_line
int 21h
jmp menu

;=============================================================================
; VIEW ALL ACCOUNTS
;=============================================================================

view_all_accounts:
mov ah, 09h
mov dx, offset sep_line
int 21h

mov ah, 09h
mov dx, offset all_acc_msg
int 21h

xor bl, bl

view_loop:
cmp bl, 5
jge view_done

mov ah, 09h
mov dx, offset acc_num
int 21h

mov al, bl
xor ah, ah
call print_number

cmp acc_status[bx], 1
je view_active

mov ah, 09h
mov dx, offset acc_inactive
int 21h
jmp view_next

view_active:
mov ah, 09h
mov dx, offset acc_active
int 21h

push bx
mov bh, 0
shl bx, 1
mov ax, balances[bx]
call print_number
pop bx

mov ah, 02h
mov dl, 13
int 21h
mov dl, 10
int 21h

view_next:
inc bl
jmp view_loop

view_done:
mov ah, 09h
mov dx, offset sep_line
int 21h
jmp menu

;=============================================================================
; EXPORT TO FILE - SIMPLIFIED & STABLE
;=============================================================================

export_blockchain:
mov ah, 09h
mov dx, offset export_msg
int 21h

; Delete old file
mov ah, 41h
mov dx, offset filename
int 21h

; Create new file
mov ah, 3Ch
mov cx, 0
mov dx, offset filename
int 21h
jc export_error
mov filehandle, ax

; Write header (45 bytes)
mov bx, filehandle
mov ah, 40h
mov cx, 45
mov dx, offset file_header
int 21h

; Export each account
mov cl, 0

export_loop:
cmp cl, 5
jge export_complete

; Check if active
xor bh, bh
mov bl, cl
cmp acc_status[bx], 0
je next_account

; Build line in buffer
call build_account_line

; IMPORTANT: Save CL before using CX!
push cx

; Write the line
mov ah, 40h
mov bx, filehandle
mov dx, offset linebuffer
mov cx, di  ; DI has the length
int 21h

; Restore CL
pop cx

next_account:
inc cl
jmp export_loop

export_complete:
; Close file
mov ah, 3Eh
mov bx, filehandle
int 21h

mov ah, 09h
mov dx, offset export_ok
int 21h
jmp menu

export_error:
jmp menu

;=============================================================================
; BUILD ACCOUNT LINE IN BUFFER
;=============================================================================

build_account_line:
push ax
push bx
push cx
push dx
push si

; CRITICAL: Save account number in SI before CX gets corrupted!
xor ch, ch
mov si, cx  ; SI = account number

; Clear buffer
push di
mov di, offset linebuffer
mov al, 0
mov cx, 20
rep stosb  ; This corrupts CL!
pop di

; Start building at linebuffer
mov di, offset linebuffer

; Account number - use SI instead of CL!
mov ax, si
add al, '0'
stosb

; Comma
mov al, ','
stosb

; Transaction type - use SI instead of CL!
mov bx, si
mov al, last_txn[bx]
stosb

; Comma
mov al, ','
stosb

; Balance - use SI instead of CL!
mov bx, si
shl bx, 1
mov ax, balances[bx]
call num_to_buffer

; CRLF
mov al, 13
stosb
mov al, 10
stosb

; Calculate length (DI - start)
sub di, offset linebuffer

pop si
pop dx
pop cx
pop bx
pop ax
ret

;=============================================================================
; CONVERT NUMBER TO BUFFER
;=============================================================================

num_to_buffer:
push ax
push bx
push cx
push dx
push si

cmp ax, 0
jne ntb_not_zero

mov al, '0'
stosb
jmp ntb_done

ntb_not_zero:
; Convert to string using stack
mov si, sp
sub sp, 10
mov bx, sp

mov cx, 0

ntb_divide:
push bx
mov bx, 10
xor dx, dx
div bx
pop bx
add dl, '0'
mov [bx], dl
inc bx
inc cx
cmp ax, 0
jne ntb_divide

; Now reverse copy to DI
ntb_copy:
dec bx
mov al, [bx]
stosb
loop ntb_copy

mov sp, si

ntb_done:
pop si
pop dx
pop cx
pop bx
pop ax
ret

;=============================================================================
; PRINT NUMBER TO SCREEN
;=============================================================================

print_number:
push ax
push bx
push cx
push dx

cmp ax, 0
jne pn_loop
mov dl, '0'
mov ah, 02h
int 21h
jmp pn_done

pn_loop:
mov bx, 10
xor cx, cx

pn_div:
xor dx, dx
div bx
push dx
inc cx
cmp ax, 0
jne pn_div

pn_print:
pop dx
add dl, '0'
mov ah, 02h
int 21h
loop pn_print

pn_done:
pop dx
pop cx
pop bx
pop ax
ret

;=============================================================================
; EXIT
;=============================================================================

exit_program:
mov ah, 4Ch
mov al, 0
int 21h

end banking_entry