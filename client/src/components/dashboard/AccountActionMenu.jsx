import { useEffect, useRef } from 'react'

const AccountActionMenu = ({ onEdit, onAdjustBalance, onArchive, onClose }) => {
  const menuRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        onClose()
      }
    }
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [onClose])

  return (
    <div
      ref={menuRef}
      className="action-menu absolute right-0 top-full z-50 mt-1 animate-slide-up"
    >
      <div className="py-1.5">
        <button
          type="button"
          className="action-menu-item"
          onClick={() => { onEdit(); onClose() }}
        >
          <span className="text-sm">✏️</span>
          Edit Account
        </button>
        <button
          type="button"
          className="action-menu-item"
          onClick={() => { onAdjustBalance(); onClose() }}
        >
          <span className="text-sm">⚖️</span>
          Adjust Balance
        </button>
        <div className="mx-3 my-1 border-t border-[#1f2228]" />
        <button
          type="button"
          className="action-menu-item action-menu-item--danger"
          onClick={() => {
            onArchive()
            onClose()
          }}
        >
          <span className="text-sm">🗑</span>
          Delete account
        </button>
      </div>
    </div>
  )
}

export default AccountActionMenu
