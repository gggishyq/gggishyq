import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl">
      <Card className="p-8 text-center">
        <div className="display-font text-3xl font-bold">404</div>
        <div className="mt-2 text-sm text-white/65">页面不存在或已被移动</div>
        <div className="mt-6 flex justify-center">
          <Link to="/">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4" />
              返回首页
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}

