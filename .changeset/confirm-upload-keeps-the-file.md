---
'@bieberkit/storage': patch
---

`confirmUpload` deletes a file only when the policy refuses its size, its type or its content (S-02). An error of the disk, such as a connection that dropped, is thrown as it is and the file stays, so the upload can be confirmed again. Before, any error deleted the file and answered `STORAGE_UPLOAD_REJECTED`.
