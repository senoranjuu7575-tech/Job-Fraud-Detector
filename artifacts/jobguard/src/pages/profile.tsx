import { useGetMe } from "@workspace/api-client-react";
import { useClerk } from "@clerk/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { LogOut, User, Mail, Shield } from "lucide-react";
import { motion } from "framer-motion";

export default function Profile() {
  const { data: me, isLoading } = useGetMe();
  const { signOut } = useClerk();

  if (isLoading) {
    return (
      <div className="max-w-md mx-auto mt-10">
        <Skeleton className="h-80 rounded-xl" />
      </div>
    );
  }

  if (!me) return null;

  const initials = me.name ? me.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'U';

  return (
    <div className="max-w-md mx-auto mt-10">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="glass-panel border-0 overflow-hidden text-center relative">
          <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-b from-primary/20 to-transparent" />
          
          <CardHeader className="pb-0 pt-10">
            <div className="mx-auto bg-background p-1.5 rounded-full inline-block relative z-10 border border-border/50 shadow-xl">
              <Avatar className="w-24 h-24">
                <AvatarFallback className="bg-primary text-primary-foreground text-2xl font-bold">
                  {initials}
                </AvatarFallback>
              </Avatar>
            </div>
            <CardTitle className="text-2xl mt-4">{me.name}</CardTitle>
            <div className="flex justify-center mt-2">
              <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 flex items-center gap-1">
                <Shield className="w-3 h-3" />
                {me.role.toUpperCase()}
              </Badge>
            </div>
          </CardHeader>
          
          <CardContent className="mt-8 space-y-6">
            <div className="bg-black/20 rounded-xl p-4 border border-white/5 space-y-4">
              <div className="flex items-center gap-3 text-left">
                <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center text-muted-foreground">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase font-semibold tracking-wider">Full Name</p>
                  <p className="font-medium text-foreground">{me.name}</p>
                </div>
              </div>
              
              <div className="w-full h-px bg-border/50" />
              
              <div className="flex items-center gap-3 text-left">
                <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center text-muted-foreground">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase font-semibold tracking-wider">Email Address</p>
                  <p className="font-medium text-foreground">{me.email}</p>
                </div>
              </div>
            </div>

            <Button 
              variant="destructive" 
              className="w-full shadow-lg shadow-destructive/20"
              onClick={() => signOut({ redirectUrl: "/" })}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
