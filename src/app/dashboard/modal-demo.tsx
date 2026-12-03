"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

export function ModalDemo() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        فتح النافذة
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="نافذة مودال"
        description="نافذة متاحة مع مصيدة تركيز، وإغلاق بـEscape أو النقر على الخلفية."
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              إلغاء
            </Button>
            <Button onClick={() => setOpen(false)}>تأكيد</Button>
          </>
        }
      >
        <p className="leading-7 text-az-muted">
          محتوى النافذة. يمكنك التنقل بـTab وShift+Tab دون مغادرة النافذة،
          والضغط على Escape للإغلاق.
        </p>
      </Modal>
    </>
  );
}
